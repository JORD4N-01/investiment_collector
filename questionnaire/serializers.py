from __future__ import annotations

from rest_framework import serializers

from .models import Opcao, PerfilInvestidor, Pergunta


class RespostaItemSerializer(serializers.Serializer):
	pergunta_id = serializers.IntegerField(min_value=1)
	opcao_id = serializers.IntegerField(min_value=1)


class QuestionarioRequestSerializer(serializers.Serializer):
	respostas = RespostaItemSerializer(many=True, allow_empty=False)

	def validate(self, attrs):
		respostas = attrs['respostas']
		pergunta_ids = [item['pergunta_id'] for item in respostas]
		opcao_ids = [item['opcao_id'] for item in respostas]

		if len(set(pergunta_ids)) != len(pergunta_ids):
			raise serializers.ValidationError(
				{'respostas': ['Cada pergunta deve ser enviada apenas uma vez.']}
			)

		perguntas = Pergunta.objects.filter(id__in=pergunta_ids, ativa=True)
		perguntas_validas = {pergunta.id for pergunta in perguntas}
		perguntas_invalidas = sorted(set(pergunta_ids) - perguntas_validas)
		if perguntas_invalidas:
			raise serializers.ValidationError(
				{
					'respostas': [
						f'Perguntas inválidas ou inativas: {", ".join(str(item) for item in perguntas_invalidas)}.'
					]
				}
			)

		opcoes = Opcao.objects.filter(id__in=opcao_ids)
		opcoes_por_id = {opcao.id: opcao for opcao in opcoes}
		opcoes_invalidas = sorted(set(opcao_ids) - set(opcoes_por_id.keys()))
		if opcoes_invalidas:
			raise serializers.ValidationError(
				{
					'respostas': [
						f'Opções inválidas: {", ".join(str(item) for item in opcoes_invalidas)}.'
					]
				}
			)

		for item in respostas:
			opcao = opcoes_por_id[item['opcao_id']]
			if opcao.pergunta_id != item['pergunta_id']:
				raise serializers.ValidationError(
					{
						'respostas': [
							f"A opção {item['opcao_id']} não pertence à pergunta {item['pergunta_id']}."
						]
					}
				)

		return attrs


class QuestionarioResponseSerializer(serializers.Serializer):
	perfil = serializers.CharField()
	score = serializers.IntegerField()
	descricao = serializers.CharField()


class PerfilResponseSerializer(serializers.ModelSerializer):
	criado_em = serializers.SerializerMethodField()

	def get_criado_em(self, obj) -> str:
		return obj.criado_em.date().isoformat()

	class Meta:
		model = PerfilInvestidor
		fields = ('tipo', 'score', 'criado_em')