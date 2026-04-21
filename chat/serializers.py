from __future__ import annotations

from rest_framework import serializers


class HistoricoItemSerializer(serializers.Serializer):
	role = serializers.ChoiceField(choices=['user', 'assistant'])
	content = serializers.CharField()


class AssistenteRequestSerializer(serializers.Serializer):
	mensagem = serializers.CharField()
	historico = HistoricoItemSerializer(many=True, required=False, default=list)
	contexto = serializers.DictField(required=False, default=dict)


class AssistenteResponseSerializer(serializers.Serializer):
	resposta = serializers.CharField()