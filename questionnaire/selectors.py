from __future__ import annotations

from django.contrib.auth import get_user_model

from .models import Opcao, Pergunta, PerfilInvestidor, RespostaQuestionario

User = get_user_model()


def get_active_questions() -> list[Pergunta]:
	return list(Pergunta.objects.filter(ativa=True).prefetch_related('opcoes'))


def get_user_answers(*, user: User) -> dict[int, int]:
	"""Mapeia pergunta_id -> opcao_id para o usuário."""
	rows = (
		RespostaQuestionario.objects.filter(usuario=user)
		.values_list('pergunta_id', 'opcao_id')
	)
	return {pergunta_id: opcao_id for pergunta_id, opcao_id in rows}


def get_profile_for_user(*, user: User) -> PerfilInvestidor | None:
	return PerfilInvestidor.objects.filter(usuario=user).first()


def get_options_by_ids(option_ids: list[int]) -> dict[int, Opcao]:
	options = Opcao.objects.filter(id__in=option_ids)
	return {o.id: o for o in options}
