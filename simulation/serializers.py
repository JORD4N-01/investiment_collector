from __future__ import annotations

from decimal import Decimal

from rest_framework import serializers


class SimuladorRequestSerializer(serializers.Serializer):
	valor_inicial = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=Decimal('0.01'))
	aporte_mensal = serializers.DecimalField(
		max_digits=12,
		decimal_places=2,
		min_value=Decimal('0.00'),
		required=False,
		default=Decimal('0.00'),
	)
	prazo_meses = serializers.IntegerField(min_value=1, max_value=600)
	cnpj_fundo = serializers.CharField(required=False, allow_blank=True, allow_null=True)

	def validate_cnpj_fundo(self, value):
		if value is None:
			return None
		value = value.strip()
		return value or None


class EvolucaoItemSerializer(serializers.Serializer):
	mes = serializers.IntegerField()
	valor = serializers.DecimalField(max_digits=14, decimal_places=2)


class SimuladorResponseSerializer(serializers.Serializer):
	valor_final = serializers.DecimalField(max_digits=14, decimal_places=2)
	juros_acumulados = serializers.DecimalField(max_digits=14, decimal_places=2)
	evolucao = EvolucaoItemSerializer(many=True)