from django.shortcuts import render


def login_view(request):
	"""Tela de login (placeholder, sem autenticação real por enquanto)."""
	return render(request, 'users/login.html')
