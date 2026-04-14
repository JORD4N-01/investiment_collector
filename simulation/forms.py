from __future__ import annotations

from django import forms


class SimulationForm(forms.Form):
	amount = forms.CharField(required=True)
	investment_type = forms.ChoiceField(
		choices=[
			('renda_fixa', 'Renda fixa'),
			('fundos', 'Fundos'),
			('acoes', 'Ações'),
		],
		required=True,
	)

	def clean_amount(self) -> float:
		raw = (self.cleaned_data.get('amount') or '').strip()
		raw = raw.replace('.', '').replace(',', '.') if raw.count(',') == 1 else raw.replace(',', '.')
		try:
			value = float(raw)
		except ValueError as exc:
			raise forms.ValidationError('Informe um valor numérico válido.') from exc
		if value < 0:
			raise forms.ValidationError('O valor não pode ser negativo.')
		return value
