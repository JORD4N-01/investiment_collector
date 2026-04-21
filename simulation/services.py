from __future__ import annotations

import math
from decimal import Decimal, ROUND_HALF_UP

from rest_framework.exceptions import ValidationError

from fundos.models import Fundo, FundoInformeDiario
from questionnaire.models import PerfilInvestidor

from .models import SimulacaoInvestimento


def simulate_investment(*, amount: float, investment_type: str) -> dict:
	"""Simulação totalmente fictícia (MVP).

	Retorna um payload simples para renderização.
	"""
	rate_by_type = {
		'renda_fixa': 0.08,
		'fundos': 0.10,
		'acoes': 0.14,
	}
	annual_rate = rate_by_type.get(investment_type, 0.08)
	projected = amount * (1 + annual_rate)

	return {
		'amount': amount,
		'investment_type': investment_type,
		'annual_rate': annual_rate,
		'projected': projected,
	}


def project_final_value(
	*,
	valor_inicial: Decimal,
	aporte_mensal: Decimal,
	prazo_meses: int,
	taxa_anual_percent: Decimal,
) -> Decimal:
	"""Projeção mensal composta (educativa) para exibição no histórico.

	Observação: a lógica principal do simulador roda no frontend (JS). Este helper existe
	apenas para mostrar um resumo coerente quando fixtures vêm com valor_final=0.
	"""
	annual = float(taxa_anual_percent) / 100.0
	monthly_rate = math.pow(1.0 + annual, 1.0 / 12.0) - 1.0

	value = float(valor_inicial)
	monthly = float(aporte_mensal)
	months = int(max(0, prazo_meses))

	for _ in range(months):
		value = value * (1.0 + monthly_rate) + monthly

	return Decimal(str(value)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)


def _taxa_mensal_por_perfil(tipo: str) -> Decimal:
	taxas = {
		PerfilInvestidor.Tipo.CONSERVADOR: Decimal('0.005'),
		PerfilInvestidor.Tipo.MODERADO: Decimal('0.008'),
		PerfilInvestidor.Tipo.ARROJADO: Decimal('0.012'),
	}
	return taxas.get(tipo, Decimal('0.008'))


def _taxa_mensal_por_fundo(cnpj_fundo: str) -> tuple[Fundo, Decimal]:
	try:
		fundo = Fundo.objects.get(cnpj=cnpj_fundo)
	except Fundo.DoesNotExist as exc:
		raise ValidationError({'cnpj_fundo': ['Fundo não encontrado.']}) from exc

	informes = list(
		FundoInformeDiario.objects.filter(fundo=fundo)
		.order_by('-data')
		.values('valor_cota')[:2]
	)

	if len(informes) >= 2:
		atual = Decimal(informes[0]['valor_cota'])
		anterior = Decimal(informes[1]['valor_cota'])
		if anterior <= 0:
			raise ValidationError({'cnpj_fundo': ['Histórico inválido para cálculo da taxa.']})

		taxa_diaria = (atual / anterior) - Decimal('1')
		taxa_mensal = (Decimal('1') + taxa_diaria) ** 21 - Decimal('1')
		if taxa_mensal <= Decimal('-1'):
			raise ValidationError({'cnpj_fundo': ['Histórico inválido para cálculo da taxa.']})
		return fundo, taxa_mensal

	if fundo.rentabilidade_12m is not None:
		anual_float = float(Decimal(fundo.rentabilidade_12m) / Decimal('100'))
		taxa_mensal = Decimal(str(math.pow(1.0 + anual_float, 1.0 / 12.0) - 1.0))
		return fundo, taxa_mensal

	raise ValidationError({'cnpj_fundo': ['Fundo sem histórico suficiente para simulação.']})


def calcular_simulacao(
	*,
	usuario,
	valor_inicial: Decimal,
	aporte_mensal: Decimal,
	prazo_meses: int,
	cnpj_fundo: str | None = None,
) -> dict:
	fundo = None
	if cnpj_fundo:
		fundo, taxa_mensal = _taxa_mensal_por_fundo(cnpj_fundo)
		tipo_investimento = 'fundos'
	else:
		try:
			perfil = PerfilInvestidor.objects.get(usuario=usuario)
		except PerfilInvestidor.DoesNotExist as exc:
			raise ValidationError({'non_field_errors': ['Perfil do usuário não encontrado.']}) from exc

		taxa_mensal = _taxa_mensal_por_perfil(perfil.tipo)
		tipo_investimento = 'renda_fixa'

	valor = Decimal(valor_inicial)
	evolucao = []

	for mes in range(1, prazo_meses + 1):
		valor = (valor * (Decimal('1') + taxa_mensal)) + Decimal(aporte_mensal)
		valor_mes = valor.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
		evolucao.append({'mes': mes, 'valor': valor_mes})

	valor_final = valor.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
	contribuicao_total = Decimal(valor_inicial) + (Decimal(aporte_mensal) * prazo_meses)
	juros_acumulados = (valor_final - contribuicao_total).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
	taxa_anual = (((Decimal('1') + taxa_mensal) ** 12) - Decimal('1')) * Decimal('100')
	taxa_anual = taxa_anual.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

	SimulacaoInvestimento.objects.create(
		usuario=usuario,
		fundo=fundo,
		valor_inicial=valor_inicial,
		aporte_mensal=aporte_mensal,
		prazo_meses=prazo_meses,
		tipo_investimento=tipo_investimento,
		taxa_anual=taxa_anual,
		valor_final=valor_final,
	)

	return {
		'valor_final': valor_final,
		'juros_acumulados': juros_acumulados,
		'evolucao': evolucao,
	}
