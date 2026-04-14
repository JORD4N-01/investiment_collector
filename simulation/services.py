from __future__ import annotations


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
