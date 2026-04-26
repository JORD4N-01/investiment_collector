from django.shortcuts import render


def home(request):
	"""Landing page do sistema."""
	return render(request, 'core/home.html')


def sobre(request):
	"""Página sobre o sistema."""
	return render(request, 'core/sobre.html')


def funcionalidades(request):
	"""Página de funcionalidades."""
	return render(request, 'core/funcionalidades.html')


def como_funciona(request):
	"""Página de como funciona."""
	return render(request, 'core/como_funciona.html')
