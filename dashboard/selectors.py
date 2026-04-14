from __future__ import annotations

from chat.selectors import get_initial_messages


def get_investor_profile_from_session(session) -> str:
	"""Obtém o perfil do investidor salvo em sessão (MVP)."""
	return session.get('investor_profile') or 'Moderado'


def get_dashboard_context(*, session) -> dict:
	"""Monta o contexto do dashboard (dados mockados no MVP)."""
	return {
		'investor_profile': get_investor_profile_from_session(session),
		'messages': get_initial_messages(),
	}
