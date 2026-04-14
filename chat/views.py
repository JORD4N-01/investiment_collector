from django.shortcuts import render

from .selectors import get_initial_messages


def chat_view(request):
	"""Chat com IA (simulado/hardcoded inicialmente)."""
	return render(request, 'chat/index.html', {'messages': get_initial_messages()})
