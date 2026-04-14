from django.shortcuts import render


def questionnaire_view(request):
	"""Questionário para identificar perfil de investidor (UI inicial)."""
	result = None

	if request.method == 'POST':
		risk = request.POST.get('risk')
		experience = request.POST.get('experience')
		horizon = request.POST.get('horizon')

		# Regra simples e fictícia apenas para o MVP.
		if risk == 'alta' and experience in {'media', 'alta'}:
			profile = 'Arrojado'
		elif risk == 'media' or horizon == 'medio':
			profile = 'Moderado'
		else:
			profile = 'Conservador'

		request.session['investor_profile'] = profile

		result = {
			'profile': profile,
		}

	return render(request, 'questionnaire/form.html', {'result': result})
