from __future__ import annotations

from django.db import models


class Fundo(models.Model):
	cnpj = models.CharField(max_length=18, unique=True)
	nome = models.CharField(max_length=255)
	classe = models.CharField(max_length=80, blank=True)
	subclasse = models.CharField(max_length=120, blank=True)
	administrador = models.CharField(max_length=255, blank=True)
	gestor = models.CharField(max_length=255, blank=True)

	class Meta:
		verbose_name = 'Fundo'
		verbose_name_plural = 'Fundos'
		ordering = ['nome']

	def __str__(self) -> str:
		return f"{self.nome} ({self.cnpj})"


class FundoInformeDiario(models.Model):
	fundo = models.ForeignKey(Fundo, on_delete=models.CASCADE, related_name='informes_diarios')
	data = models.DateField()
	valor_cota = models.DecimalField(max_digits=18, decimal_places=8)
	patrimonio_liquido = models.DecimalField(max_digits=22, decimal_places=2, null=True, blank=True)

	class Meta:
		verbose_name = 'Informe diário do fundo'
		verbose_name_plural = 'Informes diários do fundo'
		unique_together = [('fundo', 'data')]
		ordering = ['fundo', 'data']

	def __str__(self) -> str:
		return f"{self.fundo.cnpj} - {self.data}"


class FundoCarteira(models.Model):
	fundo = models.ForeignKey(Fundo, on_delete=models.CASCADE, related_name='carteiras')
	competencia = models.CharField(max_length=7, help_text='YYYY-MM')
	itens = models.JSONField(default=list)

	class Meta:
		verbose_name = 'Carteira do fundo'
		verbose_name_plural = 'Carteiras do fundo'
		unique_together = [('fundo', 'competencia')]
		ordering = ['fundo', 'competencia']

	def __str__(self) -> str:
		return f"{self.fundo.cnpj} - {self.competencia}"
