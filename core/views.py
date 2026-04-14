from django.shortcuts import render


def home(request):
	"""Landing page do sistema."""
	return render(request, 'core/home.html')
