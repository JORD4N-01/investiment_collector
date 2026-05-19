from __future__ import annotations

import re

from django.conf import settings

from django import forms
from django.contrib.auth import authenticate, get_user_model

SEED_PASSWORD = 'teste123'
SEED_USERS = {
	'conservador@teste.com': 'Conservador',
	'moderado@teste.com': 'Moderado',
	'arrojado@teste.com': 'Arrojado',
}


def _base_username(email: str) -> str:
	local = (email.split('@')[0] if '@' in email else email).strip().lower()
	local = re.sub(r'[^a-z0-9_\-\.]+', '', local)
	local = local.replace('.', '_').replace('-', '_')
	return local or 'usuario'


def _build_unique_username(email: str) -> str:
	User = get_user_model()
	base = _base_username(email)
	username = base
	counter = 1
	while User.objects.filter(username__iexact=username).exists():
		counter += 1
		username = f'{base}{counter}'
	return username


class LoginForm(forms.Form):
	email = forms.EmailField(required=True)
	password = forms.CharField(widget=forms.PasswordInput, required=True)

	user = None

	def clean(self):
		cleaned = super().clean()
		email = (cleaned.get('email') or '').strip()
		password = cleaned.get('password') or ''

		User = get_user_model()
		try:
			user_obj = User.objects.get(email__iexact=email)
		except User.DoesNotExist:
			if settings.DEBUG and email in SEED_USERS and password == SEED_PASSWORD:
				username = _build_unique_username(email)
				user_obj = User.objects.create_user(username=username, email=email, password=password)
				user_obj.first_name = SEED_USERS[email]
				user_obj.save(update_fields=['first_name'])
			else:
				raise forms.ValidationError('E-mail ou senha inválidos.')

		user = authenticate(username=user_obj.username, password=password)
		if user is None:
			raise forms.ValidationError('E-mail ou senha inválidos.')

		self.user = user
		return cleaned


class RegisterForm(forms.Form):
	name = forms.CharField(label='Nome', max_length=150, required=True)
	email = forms.EmailField(required=True)
	password = forms.CharField(widget=forms.PasswordInput, required=True)

	def clean_email(self):
		email = (self.cleaned_data.get('email') or '').strip()
		User = get_user_model()
		if User.objects.filter(email__iexact=email).exists():
			raise forms.ValidationError('Este e-mail já está cadastrado.')
		return email

	def save(self):
		User = get_user_model()

		name = (self.cleaned_data.get('name') or '').strip()
		email = (self.cleaned_data.get('email') or '').strip()
		password = self.cleaned_data.get('password') or ''

		username = _build_unique_username(email)

		user = User.objects.create_user(username=username, email=email, password=password)
		# Guardamos o nome no first_name (modelo padrão do Django).
		user.first_name = name
		user.save(update_fields=['first_name'])
		return user
