from __future__ import annotations

from dataclasses import dataclass

from .models import PerfilInvestidor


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


@dataclass(frozen=True)
class QuestionnaireResult:
	tipo: str
	score: int
	raw_score: int


def score_from_raw(*, raw_score: int) -> int:
	"""Converte a soma bruta (10–30) para uma escala mais amigável (20–70).

	O mock data já vem com exemplos de score 20/45/70, então usamos uma
	transformação linear que respeita esses pontos.
	"""
	return int(round((2.5 * raw_score) - 5))


def classify_profile_type(*, score: int) -> str:
	"""Classifica o tipo do perfil a partir do score (MVP educativo)."""
	if score <= 30:
		return PerfilInvestidor.Tipo.CONSERVADOR
	if score <= 60:
		return PerfilInvestidor.Tipo.MODERADO
	return PerfilInvestidor.Tipo.ARROJADO


def calculate_profile_from_points(*, points: list[int]) -> QuestionnaireResult:
	"""Calcula score e tipo a partir de uma lista de pontuações (1–3 por pergunta)."""
	raw_score = sum(points)
	score = score_from_raw(raw_score=raw_score)
	tipo = classify_profile_type(score=score)
	return QuestionnaireResult(tipo=tipo, score=score, raw_score=raw_score)
