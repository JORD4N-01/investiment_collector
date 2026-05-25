from __future__ import annotations

from chat.selectors import get_sidebar_messages
from questionnaire.models import PerfilInvestidor


def _first_name(user) -> str:
	name = (getattr(user, 'first_name', '') or '').strip()
	return name or 'Usuario'


def get_profile_for_user(*, user, session) -> PerfilInvestidor:
	"""Obtém o perfil do investidor (preferência: banco; fallback: sessão)."""
	profile = PerfilInvestidor.objects.filter(usuario=user).first()
	if profile:
		return profile

	# Fallback (MVP): caso o usuário ainda não tenha PerfilInvestidor salvo.
	label = session.get('investor_profile') or 'Moderado'
	tipo = PerfilInvestidor.Tipo.MODERADO
	if label.lower().startswith('conserv'):
		tipo = PerfilInvestidor.Tipo.CONSERVADOR
	elif label.lower().startswith('arro'):
		tipo = PerfilInvestidor.Tipo.ARROJADO
	return PerfilInvestidor(usuario=user, tipo=tipo, score=int(session.get('investor_score') or 45))


def get_dashboard_context(*, user, session) -> dict:
	"""Monta o contexto do dashboard com dados reais do usuario."""
	profile = get_profile_for_user(user=user, session=session)

	return {
		'user_first_name': _first_name(user),
		'investor_profile': profile.get_tipo_display(),
		'investor_profile_type': profile.tipo,
		'investor_score': profile.score,
		'messages': get_sidebar_messages(
			user=user,
			profile_label=profile.get_tipo_display(),
			page_context='dashboard',
		),
	}
