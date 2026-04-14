from django.shortcuts import render


def dashboard_view(request):
	"""Painel principal (UI inicial com cards e área de gráficos)."""
	investor_profile = request.session.get('investor_profile') or 'Moderado'
	context = {
		'investor_profile': investor_profile,
		'messages': [
			{'role': 'assistant', 'content': 'Bem-vindo! Quer focar em segurança, equilíbrio ou maior risco?'},
			{'role': 'user', 'content': 'Quero equilíbrio, mas sem sustos.'},
			{'role': 'assistant', 'content': 'Perfil moderado combina com diversificação e metas bem definidas.'},
		],
	}
	return render(request, 'dashboard/index.html', context)
