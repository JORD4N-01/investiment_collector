from __future__ import annotations

from django.contrib.auth import login
from django.shortcuts import redirect, render
from django.utils.http import url_has_allowed_host_and_scheme

from questionnaire.models import PerfilInvestidor

from .forms import LoginForm, RegisterForm


def login_view(request):
	"""Tela de login (MVP) para usar usuários seedados."""
	next_url = request.POST.get('next') or request.GET.get('next') or ''
	form = LoginForm(request.POST or None)

	if request.method == 'POST' and form.is_valid():
		login(request, form.user)

		if next_url and url_has_allowed_host_and_scheme(next_url, allowed_hosts={request.get_host()}):
			return redirect(next_url)

		# Se já existe perfil no banco, vai direto ao dashboard.
		if PerfilInvestidor.objects.filter(usuario=request.user).exists():
			return redirect('dashboard:index')
		return redirect('questionnaire:form')

	context = {
		'form': form,
		'next': next_url,
	}
	return render(request, 'users/login.html', context)


def register_view(request):
	"""Tela de cadastro (MVP)."""
	form = RegisterForm(request.POST or None)

	if request.method == 'POST' and form.is_valid():
		user = form.save()
		login(request, user)
		return redirect('questionnaire:form')

	return render(request, 'users/register.html', {'form': form})


def auth_error_view(request):
	"""Tela amigável para falha de autenticação (MVP)."""
	return render(request, 'users/auth_error.html')
