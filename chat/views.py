from django.shortcuts import render


def chat_view(request):
	"""Chat com IA (simulado/hardcoded inicialmente)."""
	context = {
		'messages': [
			{'role': 'assistant', 'content': 'Olá! Posso te ajudar a entender seu perfil e sugerir investimentos (simulado).'},
			{'role': 'user', 'content': 'Quero investir com segurança. Por onde começo?'},
			{'role': 'assistant', 'content': 'Comece definindo prazo, objetivo e tolerância a risco — depois simulamos cenários.'},
		]
	}
	return render(request, 'chat/index.html', context)
