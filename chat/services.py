from __future__ import annotations

import unicodedata


def _normalizar_texto(texto: str) -> str:
	sem_acentos = ''.join(
		char for char in unicodedata.normalize('NFKD', texto) if not unicodedata.combining(char)
	)
	return sem_acentos.lower().strip()


def resposta_mock(*, mensagem: str, historico: list | None = None, contexto: dict | None = None) -> str:
	_ = historico
	_ = contexto

	texto = _normalizar_texto(mensagem)

	faq = {
		'cdi': 'CDI e uma taxa de referencia do mercado interbancario, muito usada para comparar produtos de renda fixa.',
		'selic': 'Selic e a taxa basica de juros da economia brasileira, definida pelo Banco Central.',
		'tesouro direto': 'Tesouro Direto permite investir em titulos publicos com diferentes prazos e objetivos.',
		'renda fixa': 'Renda fixa inclui produtos com regras de remuneracao definidas, como CDBs e titulos publicos.',
		'renda variavel': 'Renda variavel envolve oscilacao de precos, como acoes e alguns fundos, com maior risco e potencial de retorno.',
		'fundo': 'Fundos reúnem recursos de varios investidores e aplicam conforme uma estrategia definida em regulamento.',
		'acao': 'Acoes representam participacao em empresas e podem variar bastante no curto prazo.',
		'risco': 'Risco e a possibilidade de o retorno ser diferente do esperado, inclusive com perdas.',
		'diversificacao': 'Diversificacao e distribuir investimentos em diferentes ativos para reduzir concentracao de risco.',
		'inflacao': 'Inflacao e o aumento geral de precos ao longo do tempo, reduzindo poder de compra.',
		'ipca': 'IPCA e o principal indice de inflacao no Brasil e pode ser usado como referencia de rendimento real.',
	}

	for keyword, resposta in faq.items():
		if keyword in texto:
			return resposta

	return (
		'Posso te ajudar com conceitos de investimentos de forma educativa. '
		'Tente perguntar sobre CDI, Selic, risco, diversificacao ou inflacao.'
	)