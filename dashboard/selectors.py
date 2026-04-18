from __future__ import annotations

from chat.selectors import get_sidebar_messages
from questionnaire.models import PerfilInvestidor


def _display_name(user) -> str:
	name = (getattr(user, 'first_name', '') or '').strip()
	return name or getattr(user, 'username', 'Usuário')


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


def _allocation_by_profile(tipo: str) -> dict:
	if tipo == PerfilInvestidor.Tipo.CONSERVADOR:
		return {'Renda fixa': 70, 'Fundos': 20, 'Ações': 10}
	if tipo == PerfilInvestidor.Tipo.ARROJADO:
		return {'Renda fixa': 25, 'Fundos': 25, 'Ações': 50}
	return {'Renda fixa': 50, 'Fundos': 30, 'Ações': 20}


def _risk_return_by_profile(tipo: str) -> dict:
	# Valores educativos mockados (0–10)
	if tipo == PerfilInvestidor.Tipo.CONSERVADOR:
		return {
			'labels': ['Renda fixa', 'Fundos', 'Ações'],
			'risk': [2, 4, 7],
			'return': [4, 6, 8],
		}
	if tipo == PerfilInvestidor.Tipo.ARROJADO:
		return {
			'labels': ['Renda fixa', 'Fundos', 'Ações'],
			'risk': [3, 6, 9],
			'return': [5, 7, 9],
		}
	return {
		'labels': ['Renda fixa', 'Fundos', 'Ações'],
		'risk': [2, 5, 8],
		'return': [4, 7, 8],
	}


def _wealth_series_mock(tipo: str) -> dict:
	# Série mensal simples para UX (12 pontos)
	labels = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
	if tipo == PerfilInvestidor.Tipo.CONSERVADOR:
		values = [1000, 1030, 1055, 1080, 1110, 1140, 1175, 1200, 1230, 1260, 1290, 1325]
	elif tipo == PerfilInvestidor.Tipo.ARROJADO:
		values = [1000, 980, 1040, 1010, 1100, 1125, 1080, 1200, 1180, 1270, 1300, 1400]
	else:
		values = [1000, 1010, 1035, 1040, 1070, 1090, 1110, 1140, 1160, 1190, 1210, 1250]
	return {'labels': labels, 'values': values}


def get_dashboard_context(*, user, session) -> dict:
	"""Monta o contexto do dashboard (dados mockados + fixtures)."""
	profile = get_profile_for_user(user=user, session=session)
	allocation = _allocation_by_profile(profile.tipo)

	return {
		'user_display_name': _display_name(user),
		'investor_profile': profile.get_tipo_display(),
		'investor_profile_type': profile.tipo,
		'investor_score': profile.score,
		'dashboard_data': {
			'allocation': allocation,
			'wealth': _wealth_series_mock(profile.tipo),
			'risk_return': _risk_return_by_profile(profile.tipo),
		},
		'messages': get_sidebar_messages(user=user, profile_label=profile.get_tipo_display()),
	}
