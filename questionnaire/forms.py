from __future__ import annotations

from django import forms


class QuestionnaireForm(forms.Form):
	goal = forms.ChoiceField(
		choices=[
			('reserva', 'Reserva de emergência'),
			('crescimento', 'Crescimento de patrimônio'),
			('renda', 'Gerar renda'),
		],
		required=True,
	)
	
	risk = forms.ChoiceField(
		choices=[
			('baixa', 'Baixa'),
			('media', 'Média'),
			('alta', 'Alta'),
		],
		required=True,
	)

	horizon = forms.ChoiceField(
		choices=[
			('curto', 'Curto (até 1 ano)'),
			('medio', 'Médio (1 a 3 anos)'),
			('longo', 'Longo (3+ anos)'),
		],
		required=True,
	)

	experience = forms.ChoiceField(
		choices=[
			('baixa', 'Baixa'),
			('media', 'Média'),
			('alta', 'Alta'),
		],
		required=True,
	)
