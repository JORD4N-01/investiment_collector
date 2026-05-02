from __future__ import annotations

from django.db import models


class Fundo(models.Model):
    cnpj = models.CharField(max_length=32, unique=True)
    nome = models.CharField(max_length=255)
    classe = models.CharField(max_length=100, blank=True)
    subclasse = models.CharField(max_length=100, blank=True)
    administrador = models.CharField(max_length=255, blank=True)
    gestor = models.CharField(max_length=255, blank=True)
    situacao = models.CharField(max_length=50, default='EM FUNCIONAMENTO NORMAL')
    tipo_anbima = models.CharField(max_length=100, blank=True, null=True)
    atualizado_em = models.DateTimeField(auto_now=True)
    rentabilidade_12m = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=['situacao', 'classe']),
        ]

    def __str__(self) -> str:
        return f"{self.nome} ({self.cnpj})"


class FundoInformeDiario(models.Model):
    fundo = models.ForeignKey(Fundo, on_delete=models.CASCADE, related_name='informes_diarios')
    data = models.DateField()
    valor_cota = models.DecimalField(max_digits=18, decimal_places=8)
    patrimonio_liquido = models.DecimalField(max_digits=18, decimal_places=2)
    nr_cotistas = models.IntegerField(null=True, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=['fundo', 'data']),
        ]
        constraints = [
            models.UniqueConstraint(fields=['fundo', 'data'], name='uniq_fundo_informe_por_dia'),
        ]

    def __str__(self) -> str:
        return f"{self.fundo_id} - {self.data}"


class FundoCarteira(models.Model):
    fundo = models.ForeignKey(Fundo, on_delete=models.CASCADE, related_name='carteiras')
    competencia = models.CharField(max_length=7)
    itens = models.JSONField(default=list)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['fundo', 'competencia'], name='uniq_fundo_carteira_por_competencia'),
        ]

    def __str__(self) -> str:
        return f"{self.fundo_id} - {self.competencia}"
