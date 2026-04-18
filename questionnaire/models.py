from __future__ import annotations

from django.conf import settings
from django.db import models


class PerfilInvestidor(models.Model):
	class Tipo(models.TextChoices):
		CONSERVADOR = 'conservador', 'Conservador'
		MODERADO = 'moderado', 'Moderado'
		ARROJADO = 'arrojado', 'Arrojado'

	usuario = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
	tipo = models.CharField(max_length=16, choices=Tipo.choices)
	score = models.IntegerField()
	criado_em = models.DateTimeField(auto_now_add=True)
	atualizado_em = models.DateTimeField(auto_now=True)

	def __str__(self) -> str:
		return f"{self.usuario} — {self.get_tipo_display()} ({self.score})"


class Pergunta(models.Model):
	class Categoria(models.TextChoices):
		OBJETIVO = 'objetivo', 'Objetivo'
		RISCO = 'risco', 'Risco'
		HORIZONTE = 'horizonte', 'Horizonte'
		EXPERIENCIA = 'experiencia', 'Experiência'

	texto = models.CharField(max_length=255)
	categoria = models.CharField(max_length=32, choices=Categoria.choices)
	ordem = models.PositiveSmallIntegerField()
	ativa = models.BooleanField(default=True)
	peso = models.FloatField(default=1.0)

	class Meta:
		ordering = ['ordem', 'id']

	def __str__(self) -> str:
		return f"[{self.ordem}] {self.texto}"


class Opcao(models.Model):
	pergunta = models.ForeignKey(Pergunta, on_delete=models.CASCADE, related_name='opcoes')
	texto = models.CharField(max_length=255)
	pontuacao = models.IntegerField()

	def __str__(self) -> str:
		return f"{self.pergunta_id} — {self.texto} ({self.pontuacao})"


class RespostaQuestionario(models.Model):
	usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
	pergunta = models.ForeignKey(Pergunta, on_delete=models.PROTECT)
	opcao = models.ForeignKey(Opcao, on_delete=models.PROTECT)
	respondido_em = models.DateTimeField(auto_now_add=True)

	class Meta:
		indexes = [
			models.Index(fields=['usuario']),
		]
		constraints = [
			models.UniqueConstraint(fields=['usuario', 'pergunta'], name='uq_resposta_usuario_pergunta'),
		]

	def __str__(self) -> str:
		return f"{self.usuario_id} — {self.pergunta_id} => {self.opcao_id}"
