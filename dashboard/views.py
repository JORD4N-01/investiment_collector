from django.shortcuts import render


def dashboard_view(request):
	"""Painel principal (UI inicial com cards e área de gráficos)."""
	context = {
		'investor_profile': 'Moderado',
	}
	return render(request, 'dashboard/index.html', context)
