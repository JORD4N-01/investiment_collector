from django.shortcuts import render

from .selectors import get_dashboard_context


def dashboard_view(request):
	"""Painel principal (UI inicial com cards e área de gráficos)."""
	return render(request, 'dashboard/index.html', get_dashboard_context(session=request.session))
