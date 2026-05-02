from __future__ import annotations

from django import forms

from fundos.models import Fundo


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


class SimulationSaveForm(forms.Form):
	valor_inicial = forms.DecimalField(min_value=0, decimal_places=2, max_digits=12, required=True)
	aporte_mensal = forms.DecimalField(min_value=0, decimal_places=2, max_digits=12, required=True)
	prazo_meses = forms.IntegerField(min_value=1, max_value=600, required=True)
	tipo_investimento = forms.ChoiceField(
		choices=[
			('renda_fixa', 'Renda fixa'),
			('acoes', 'Renda variável'),
			('fundos', 'Misto'),
		],
		required=True,
	)
	# Ex.: 8.50 significa 8,50% ao ano
	taxa_anual = forms.DecimalField(min_value=0, max_value=100, decimal_places=2, max_digits=5, required=True)
	valor_final = forms.DecimalField(min_value=0, decimal_places=2, max_digits=12, required=True)
	cnpj_fundo = forms.CharField(required=False)

	def clean(self):
		cleaned = super().clean()
		cnpj = (cleaned.get('cnpj_fundo') or '').strip()
		if not cnpj:
			cleaned['fundo'] = None
			return cleaned

		try:
			cleaned['fundo'] = Fundo.objects.get(cnpj=cnpj)
		except Fundo.DoesNotExist:
			self.add_error('cnpj_fundo', 'Fundo não encontrado.')
			cleaned['fundo'] = None

		return cleaned
