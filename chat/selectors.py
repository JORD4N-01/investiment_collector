from __future__ import annotations

from django.contrib.auth import get_user_model

from .models import HistoricoChat

User = get_user_model()


def get_initial_messages() -> list[dict[str, str]]:
	"""Mensagens iniciais do chat (MVP, hardcoded)."""
	return [
		{
			'role': 'assistant',
			'content': 'Olá! Posso te ajudar a entender seu perfil e sugerir investimentos.',
		},
		{'role': 'user', 'content': 'Quero investir com segurança. Por onde começo?'},
		{
			'role': 'assistant',
			'content': 'Comece definindo prazo, objetivo e tolerância a risco — depois simulamos cenários.',
		},
	]


def get_sidebar_messages(
	*,
	user: User | None,
	profile_label: str | None = None,
	page_context: str = 'default',
	limit: int = 12,
) -> list[dict[str, str]]:
	"""Mensagens para o sidebar do chat.

	- Se houver histórico no banco (fixtures), usa-o.
	- Caso contrário, retorna uma mensagem de boas-vindas contextualizada.
	- Se page_context for 'simulador', ignora histórico antigo e começa perguntando sobre renda.
	- Se page_context for 'dashboard', explica os gráficos.
	"""
	if page_context == 'simulador':
		label = (profile_label or 'Moderado').strip()
		return [
			{
				'role': 'assistant',
				'content': f'Olá! Vi que você está no simulador. Para te ajudar melhor, qual é sua renda mensal líquida?',
			},
		]

	if page_context == 'dashboard':
		label = (profile_label or 'Moderado').strip()
		return [
			{
				'role': 'assistant',
				'content': f'Olá! Seu perfil é {label}. Veja o que os gráficos significam:',
			},
			{
				'role': 'assistant',
				'content': '📈 Gráfico de Patrimônio: mostra a evolução do valor do investimento ao longo do tempo (se sobe ou desce).',
			},
			{
				'role': 'assistant',
				'content': '⚖️ Risco x Retorno: compara os fundos — barras maiores = maior retorno; cor verde=baixo risco, amarelo=médio, vermelho=alto risco.',
			},
		]

	if user and getattr(user, 'is_authenticated', False):
		qs = HistoricoChat.objects.filter(usuario=user).order_by('criado_em', 'id')
		rows = list(qs.values('role', 'conteudo')[:limit])
		if rows:
			return [{'role': r['role'], 'content': r['conteudo']} for r in rows]

	label = (profile_label or 'Moderado').strip()
	return [
		{
			'role': 'assistant',
			'content': f'Olá! Seu perfil atual é {label}. Me diga seu objetivo e prazo para eu te ajudar.',
		},
		{
			'role': 'assistant',
			'content': 'Sugestões: "O que é CDI?", "Como diversificar?", "Qual prazo faz sentido para mim?"',
		},
	]
