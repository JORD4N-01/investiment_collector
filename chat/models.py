from __future__ import annotations

from django.conf import settings
from django.db import models


class HistoricoChat(models.Model):
	class Role(models.TextChoices):
		USER = 'user', 'user'
		ASSISTANT = 'assistant', 'assistant'

	usuario = models.ForeignKey(
		settings.AUTH_USER_MODEL,
		on_delete=models.CASCADE,
		null=True,
		blank=True,
	)
	role = models.CharField(max_length=16, choices=Role.choices)
	conteudo = models.TextField()
	criado_em = models.DateTimeField(auto_now_add=True)

	class Meta:
		ordering = ['criado_em', 'id']

	def __str__(self) -> str:
		return f"{self.role}: {self.conteudo[:40]}"
