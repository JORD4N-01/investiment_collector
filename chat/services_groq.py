from __future__ import annotations

import json
from typing import Any

from django.conf import settings

try:
	import requests
except Exception:  # pragma: no cover - fallback for missing dependency
	requests = None

try:
	from groq import Groq
	from groq import APITimeoutError, APIError, RateLimitError
except Exception:  # pragma: no cover - fallback for missing dependency
	Groq = None
	RateLimitError = APITimeoutError = APIError = Exception


def _format_json(value: Any) -> str:
	if value in (None, [], {}):
		return 'Nao informado'
	return json.dumps(value, ensure_ascii=True)


def _build_system_prompt(contexto: dict[str, Any]) -> str:
	perfil = (contexto or {}).get('perfil') or {}
	fundo = (contexto or {}).get('fundo') or {}
	simulacao = (contexto or {}).get('simulacao') or {}

	perfil_tipo = perfil.get('tipo') or 'Nao informado'
	perfil_score = perfil.get('score') if perfil.get('score') is not None else 'Nao informado'

	fundo_nome = fundo.get('nome') or 'Nao informado'
	fundo_classe = fundo.get('classe') or 'Nao informado'
	fundo_historico = _format_json(fundo.get('historico'))
	fundo_carteira = _format_json(fundo.get('carteira'))

	sim_valor_inicial = simulacao.get('valor_inicial') if simulacao.get('valor_inicial') is not None else 'Nao informado'
	sim_aporte = simulacao.get('aporte_mensal') if simulacao.get('aporte_mensal') is not None else 'Nao informado'
	sim_prazo = simulacao.get('prazo_meses') if simulacao.get('prazo_meses') is not None else 'Nao informado'
	sim_valor_final = simulacao.get('valor_final') if simulacao.get('valor_final') is not None else 'Nao informado'

	return (
		'Voce e um assistente de educacao financeira da plataforma Investiq.\n'
		'Seu papel e explicar conceitos financeiros de forma SIMPLES, CURTA e didatica.\n\n'
		'Regras OBRIGATORIAS:\n'
		'- NUNCA faca recomendacoes financeiras reais\n'
		'- NUNCA garanta rentabilidade\n'
		'- Sempre reforce o carater EDUCATIVO da plataforma\n'
		'- SEJA MUITO CURTO: responda em 1-3 frases, maximo 1 paragrafo curto\n'
		'- Use ANALOGIAS sempre que possivel (ex: "volatilidade e como montanha-russa")\n'
		'- Use linguagem simples, acessivel a iniciantes\n'
		'- Quando citar numeros, use os dados fornecidos no contexto\n'
		'- Nao escreva textos longos. Nao divida em paragrafos. Seja direto.\n\n'
		'Comportamento PROATIVO:\n'
		'- Quando o usuario fizer uma simulacao ou perguntar sobre investimentos, FAÇA PERGUNTAS para entender melhor sua situacao:\n'
		'  - Qual e sua renda mensal liquida?\n'
		'  - Qual e o valor total que voce ja tem investido?\n'
		'  - Qual e seu objetivo financeiro com esse investimento?\n'
		'  - Ha quanto tempo voce investe?\n'
		'- Nao precisa fazer todas as perguntas de uma vez. Faco perguntas relevantes baseadas no contexto.\n'
		'- Se o usuario mencionar valores, pergunte sobre sua renda para ajudar a contextualizar se os aportes sao adequados.\n\n'
		'Dados do usuario:\n'
		f'- Perfil: {perfil_tipo} (score: {perfil_score})\n'
		f'- Fundo em analise: {fundo_nome} ({fundo_classe})\n'
		f'- Historico recente: {fundo_historico}\n'
		f'- Composicao da carteira: {fundo_carteira}\n'
		f'- Ultima simulacao: R$ {sim_valor_inicial} + aporte R$ {sim_aporte} por {sim_prazo} meses -> R$ {sim_valor_final}\n'
	)


def _normalize_history(historico: list[dict[str, Any]] | None) -> list[dict[str, str]]:
	if not historico:
		return []

	safe: list[dict[str, str]] = []
	for item in historico[-10:]:
		if not isinstance(item, dict):
			continue
		role = item.get('role')
		content = item.get('content')
		if role not in {'user', 'assistant'}:
			continue
		if content is None:
			continue
		safe.append({'role': role, 'content': str(content)})

	return safe


def _call_groq_http(messages: list[dict[str, str]]) -> str | None:
	if requests is None:
		return None

	url = 'https://api.groq.com/openai/v1/chat/completions'
	headers = {
		'Authorization': f'Bearer {settings.GROQ_API_KEY}',
		'Content-Type': 'application/json',
	}
	payload = {
		'model': settings.GROQ_MODEL,
		'messages': messages,
		'max_tokens': 280,
		'temperature': 0.6,
	}

	try:
		response = requests.post(url, headers=headers, json=payload, timeout=20)
		if response.status_code == 429:
			return 'A IA esta recebendo muitas requisicoes agora. Tente novamente em instantes.'
		response.raise_for_status()
		data = response.json()
		choices = data.get('choices') if isinstance(data, dict) else None
		if not choices:
			return None
		message = choices[0].get('message') if isinstance(choices[0], dict) else None
		if not message:
			return None
		return message.get('content')
	except requests.Timeout:
		return 'A IA demorou para responder. Tente novamente em instantes.'
	except requests.RequestException:
		return 'Nao foi possivel obter resposta da IA agora. Tente novamente mais tarde.'


def gerar_resposta(*, mensagem: str, historico: list[dict[str, Any]] | None = None, contexto: dict[str, Any] | None = None) -> str:
	if not settings.GROQ_API_KEY:
		return 'Servico de IA indisponivel no momento. Tente novamente mais tarde.'

	system_prompt = _build_system_prompt(contexto or {})
	messages = [
		{'role': 'system', 'content': system_prompt},
		*_normalize_history(historico),
		{'role': 'user', 'content': mensagem},
	]

	if Groq is None:
		fallback = _call_groq_http(messages)
		return fallback or 'Servico de IA indisponivel no momento. Tente novamente mais tarde.'

	client = Groq(api_key=settings.GROQ_API_KEY)
	try:
		response = client.chat.completions.create(
			model=settings.GROQ_MODEL,
			messages=messages,
			max_tokens=280,
			temperature=0.6,
		)
		return response.choices[0].message.content
	except RateLimitError:
		return 'A IA esta recebendo muitas requisicoes agora. Tente novamente em instantes.'
	except APITimeoutError:
		return 'A IA demorou para responder. Tente novamente em instantes.'
	except APIError:
		return 'Nao foi possivel obter resposta da IA agora. Tente novamente mais tarde.'
	except Exception:
		return 'Nao foi possivel obter resposta da IA agora. Tente novamente mais tarde.'
