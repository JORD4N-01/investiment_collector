from __future__ import annotations


def get_initial_messages() -> list[dict[str, str]]:
	"""Mensagens iniciais do chat (MVP, hardcoded)."""
	return [
		{
			'role': 'assistant',
			'content': 'Olá! Posso te ajudar a entender seu perfil e sugerir investimentos (simulado).',
		},
		{'role': 'user', 'content': 'Quero investir com segurança. Por onde começo?'},
		{
			'role': 'assistant',
			'content': 'Comece definindo prazo, objetivo e tolerância a risco — depois simulamos cenários.',
		},
	]
