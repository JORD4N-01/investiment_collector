from django.contrib.auth.decorators import login_required
from django.shortcuts import render

from .selectors import get_dashboard_context


@login_required
def dashboard_view(request):
	"""Painel principal (UI inicial com cards e área de gráficos)."""
	return render(
		request,
		'dashboard/index.html',
		get_dashboard_context(user=request.user, session=request.session),
	)
