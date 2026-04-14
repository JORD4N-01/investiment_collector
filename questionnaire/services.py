from __future__ import annotations


def calculate_investor_profile(*, risk: str | None, experience: str | None, horizon: str | None) -> str:
	"""Calcula um perfil de investidor (regra fictícia do MVP).

	Observação: isto NÃO é recomendação financeira. É apenas uma regra simples
	para validar UI/fluxo.
	"""
	if risk == 'alta' and experience in {'media', 'alta'}:
		return 'Arrojado'
	if risk == 'media' or horizon == 'medio':
		return 'Moderado'
	return 'Conservador'
