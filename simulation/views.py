from django.shortcuts import render


def simulation_view(request):
	"""Simulador (valores fictícios; sem integração externa)."""
	result = None

	if request.method == 'POST':
		try:
			amount = float((request.POST.get('amount') or '0').replace(',', '.'))
		except ValueError:
			amount = 0.0

		investment_type = request.POST.get('investment_type') or 'renda_fixa'

		# Taxas totalmente fictícias (apenas para UI inicial)
		rate_by_type = {
			'renda_fixa': 0.08,
			'fundos': 0.10,
			'acoes': 0.14,
		}
		annual_rate = rate_by_type.get(investment_type, 0.08)
		projected = amount * (1 + annual_rate)

		result = {
			'amount': amount,
			'investment_type': investment_type,
			'annual_rate': annual_rate,
			'projected': projected,
		}

	return render(request, 'simulation/index.html', {'result': result})
