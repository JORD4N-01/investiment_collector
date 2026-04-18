from __future__ import annotations

import math
from decimal import Decimal, ROUND_HALF_UP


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
