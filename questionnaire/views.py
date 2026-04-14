from django.shortcuts import render

from .forms import QuestionnaireForm
from .services import calculate_investor_profile


def questionnaire_view(request):
	"""Questionário para identificar perfil de investidor (UI inicial)."""
	result = None
	form = QuestionnaireForm(request.POST or None)

	if request.method == 'POST' and form.is_valid():
		profile = calculate_investor_profile(
			risk=form.cleaned_data['risk'],
			experience=form.cleaned_data['experience'],
			horizon=form.cleaned_data['horizon'],
		)
		request.session['investor_profile'] = profile
		result = {'profile': profile}

	return render(request, 'questionnaire/form.html', {'result': result, 'form': form})
