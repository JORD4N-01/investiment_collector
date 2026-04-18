from __future__ import annotations

from django.conf import settings
from django.db import models


class SimulacaoInvestimento(models.Model):
	usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
	fundo = models.ForeignKey('fundos.Fundo', null=True, blank=True, on_delete=models.SET_NULL)
	valor_inicial = models.DecimalField(max_digits=12, decimal_places=2)
	aporte_mensal = models.DecimalField(max_digits=12, decimal_places=2, default=0)
	prazo_meses = models.PositiveIntegerField()
	tipo_investimento = models.CharField(max_length=32)
	# Ex.: 8.50 significa 8,50% ao ano
	taxa_anual = models.DecimalField(max_digits=5, decimal_places=2)
	valor_final = models.DecimalField(max_digits=12, decimal_places=2)
	criado_em = models.DateTimeField(auto_now_add=True)

	class Meta:
		ordering = ['-criado_em', '-id']

	def __str__(self) -> str:
		return f"{self.usuario} — {self.tipo_investimento} ({self.prazo_meses}m)"
