from django.shortcuts import render


def questionnaire_view(request):
	"""Questionário para identificar perfil de investidor (UI inicial)."""
	return render(request, 'questionnaire/form.html')
