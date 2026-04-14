from django.shortcuts import render


def dashboard_view(request):
	"""Painel principal (UI inicial com cards e área de gráficos)."""
	context = {
		'investor_profile': 'Moderado',
		'messages': [
			{'role': 'assistant', 'content': 'Bem-vindo! Quer focar em segurança, equilíbrio ou maior risco?'},
			{'role': 'user', 'content': 'Quero equilíbrio, mas sem sustos.'},
			{'role': 'assistant', 'content': 'Perfil moderado combina com diversificação e metas bem definidas.'},
		],
	}
	return render(request, 'dashboard/index.html', context)
