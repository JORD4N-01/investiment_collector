from __future__ import annotations

from typing import Any

from fundos.models import Fundo, FundoCarteira, FundoInformeDiario
from questionnaire.models import PerfilInvestidor
from simulation.models import SimulacaoInvestimento


def _to_float(value: Any) -> float | None:
	try:
		return float(value)
	except (TypeError, ValueError):
		return None


def _extract_session_fund_cnpj(session: Any) -> str | None:
	if not session:
		return None

	keys = (
		'selected_fund',
		'selectedFund',
		'fundo',
		'selected_fund_cnpj',
		'fund_cnpj',
		'fundo_cnpj',
	)

	for key in keys:
		if key not in session:
			continue
		value = session.get(key)
		if isinstance(value, dict):
			cnpj = value.get('cnpj') or value.get('CNPJ')
		else:
			cnpj = str(value).strip() if value is not None else None
		if cnpj:
			return cnpj

	return None


def _last_monthly_quotes(fundo: Fundo, months: int = 3) -> list[dict[str, Any]]:
	qs = FundoInformeDiario.objects.filter(fundo=fundo).order_by('-data')
	result: list[dict[str, Any]] = []
	seen: set[str] = set()

	for row in qs:
		key = row.data.strftime('%Y-%m')
		if key in seen:
			continue
		seen.add(key)
		result.append({'data': row.data.isoformat(), 'valor_cota': _to_float(row.valor_cota)})
		if len(result) >= months:
			break

	return list(reversed(result))


def _latest_carteira_itens(fundo: Fundo) -> list[dict[str, Any]]:
	carteira = FundoCarteira.objects.filter(fundo=fundo).order_by('-competencia').first()
	if not carteira or not carteira.itens:
		return []

	itens: list[dict[str, Any]] = []
	for item in carteira.itens:
		if not isinstance(item, dict):
			continue
		categoria = item.get('categoria') or item.get('classe') or item.get('nome')
		percentual = item.get('percentual') or item.get('pct') or item.get('percentual_total')
		if categoria is None and percentual is None:
			continue
		itens.append({'categoria': categoria, 'percentual': _to_float(percentual)})

	return itens


def montar_contexto(usuario, session: Any | None = None) -> dict[str, Any]:
	perfil = None
	if usuario and getattr(usuario, 'is_authenticated', False):
		perfil = PerfilInvestidor.objects.filter(usuario=usuario).first()

	perfil_data = None
	if perfil:
		perfil_data = {'tipo': perfil.tipo, 'score': perfil.score}

	simulacao = None
	if usuario and getattr(usuario, 'is_authenticated', False):
		simulacao = (
			SimulacaoInvestimento.objects.filter(usuario=usuario)
			.select_related('fundo')
			.order_by('-criado_em', '-id')
			.first()
		)

	simulacao_data = None
	if simulacao:
		simulacao_data = {
			'valor_inicial': _to_float(simulacao.valor_inicial),
			'aporte_mensal': _to_float(simulacao.aporte_mensal),
			'prazo_meses': simulacao.prazo_meses,
			'valor_final': _to_float(simulacao.valor_final),
		}

	fundo = None
	cnpj_from_session = _extract_session_fund_cnpj(session)
	if cnpj_from_session:
		fundo = Fundo.objects.filter(cnpj=cnpj_from_session).first()

	if not fundo and simulacao and simulacao.fundo_id:
		fundo = simulacao.fundo

	fundo_data = None
	if fundo:
		fundo_data = {
			'cnpj': fundo.cnpj,
			'nome': fundo.nome,
			'classe': fundo.classe,
			'historico': _last_monthly_quotes(fundo),
			'carteira': _latest_carteira_itens(fundo),
		}

	return {
		'perfil': perfil_data,
		'fundo': fundo_data,
		'simulacao': simulacao_data,
	}
