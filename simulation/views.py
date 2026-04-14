from django.shortcuts import render

from .forms import SimulationForm
from .services import simulate_investment


def simulation_view(request):
	"""Simulador (valores fictícios; sem integração externa)."""
	result = None
	form = SimulationForm(request.POST or None)

	if request.method == 'POST' and form.is_valid():
		result = simulate_investment(
			amount=form.cleaned_data['amount'],
			investment_type=form.cleaned_data['investment_type'],
		)

	return render(request, 'simulation/index.html', {'result': result, 'form': form})
