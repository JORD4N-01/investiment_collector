from __future__ import annotations

from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.shortcuts import redirect, render
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import PerfilInvestidor, RespostaQuestionario
from .serializers import (
	PerfilResponseSerializer,
	QuestionarioRequestSerializer,
	QuestionarioResponseSerializer,
)
from .selectors import get_active_questions, get_profile_for_user, get_user_answers
from .services import calcular_perfil, classify_profile_type, calculate_profile_from_points


@login_required
def questionnaire_view(request):
	"""Questionário (wizard) para identificar perfil de investidor (MVP)."""
	questions = get_active_questions()
	existing_answers = get_user_answers(user=request.user)
	errors: list[str] = []

	for question in questions:
		question.selected_option_id = existing_answers.get(question.id)

	if request.method == 'POST':
		answers: dict[int, int] = {}
		points: list[int] = []

		for question in questions:
			raw = (request.POST.get(f'q_{question.id}') or '').strip()
			if not raw:
				if 'Responda todas as perguntas para continuar.' not in errors:
					errors.append('Responda todas as perguntas para continuar.')
				continue
			try:
				option_id = int(raw)
			except ValueError:
				if 'Respostas inválidas. Tente novamente.' not in errors:
					errors.append('Respostas inválidas. Tente novamente.')
				continue

			option = next((o for o in question.opcoes.all() if o.id == option_id), None)
			if option is None:
				if 'Respostas inválidas. Tente novamente.' not in errors:
					errors.append('Respostas inválidas. Tente novamente.')
				continue

			answers[question.id] = option.id
			points.append(option.pontuacao)

		if not errors and len(answers) == len(questions):
			result = calculate_profile_from_points(points=points)

			with transaction.atomic():
				# Atualiza respostas do usuário (idempotente por substituição).
				RespostaQuestionario.objects.filter(usuario=request.user, pergunta_id__in=answers.keys()).delete()
				RespostaQuestionario.objects.bulk_create(
					[
						RespostaQuestionario(
							usuario=request.user,
							pergunta_id=question_id,
							opcao_id=option_id,
						)
						for question_id, option_id in answers.items()
					]
				)

				PerfilInvestidor.objects.update_or_create(
					usuario=request.user,
					defaults={'tipo': result.tipo, 'score': result.score},
				)

			# Mantemos também em sessão para compatibilidade com partes do MVP.
			request.session['investor_profile'] = PerfilInvestidor(tipo=result.tipo).get_tipo_display()
			request.session['investor_score'] = result.score

			return redirect('questionnaire:result')

		# Re-render (mantém escolhas já feitas)
		existing_answers = {
			**existing_answers,
			**answers,
		}
		for question in questions:
			question.selected_option_id = existing_answers.get(question.id)

	context = {
		'questions': questions,
		'existing_answers': existing_answers,
		'errors': errors,
	}
	return render(request, 'questionnaire/form.html', context)


@login_required
def result_view(request):
	"""Tela de resultado do perfil calculado."""
	profile = get_profile_for_user(user=request.user)

	# Fallback: se ainda não existe no banco, tenta ler da sessão.
	score = profile.score if profile else int(request.session.get('investor_score') or 45)
	tipo = profile.tipo if profile else classify_profile_type(score=score)
	profile_label = profile.get_tipo_display() if profile else PerfilInvestidor(tipo=tipo).get_tipo_display()

	profile_details = {
		PerfilInvestidor.Tipo.CONSERVADOR: {
			'icon': 'C',
			'description': 'Você prioriza estabilidade, liquidez e preservação de capital. No MVP, isso significa começar por base sólida e diversificação gradual.',
			'investments': [
				'Reserva de emergência (liquidez diária)',
				'Renda fixa pós-fixada (CDI) e títulos públicos',
				'Fundos de renda fixa de baixo risco',
			],
		},
		PerfilInvestidor.Tipo.MODERADO: {
			'icon': 'M',
			'description': 'Você busca equilíbrio entre segurança e crescimento. No MVP, o foco é combinar renda fixa com uma parcela de maior risco de forma disciplinada.',
			'investments': [
				'Renda fixa + fundos multimercado (parte do portfólio)',
				'Diversificação entre classes e prazos',
				'Aportes mensais para reduzir impacto da volatilidade',
			],
		},
		PerfilInvestidor.Tipo.ARROJADO: {
			'icon': 'A',
			'description': 'Você aceita oscilações maiores em busca de retornos no longo prazo. No MVP, isso se traduz em maior exposição a risco, mantendo regras e horizonte claro.',
			'investments': [
				'Maior parcela em renda variável (com disciplina)',
				'Fundos/ações com foco em longo prazo',
				'Diversificação para não depender de um único ativo',
			],
		},
	}

	details = profile_details.get(tipo, profile_details[PerfilInvestidor.Tipo.MODERADO])
	score_pct = max(0, min(100, int(score)))

	return render(
		request,
		'questionnaire/result.html',
		{
			'profile_label': profile_label,
			'tipo': tipo,
			'score': score,
			'score_pct': score_pct,
			'details': details,
		},
	)


class QuestionarioAPIView(APIView):
	permission_classes = [IsAuthenticated]

	@extend_schema(
		request=QuestionarioRequestSerializer,
		responses={status.HTTP_200_OK: QuestionarioResponseSerializer},
	)
	def post(self, request):
		serializer = QuestionarioRequestSerializer(data=request.data)
		serializer.is_valid(raise_exception=True)

		resultado = calcular_perfil(usuario=request.user, respostas=serializer.validated_data['respostas'])
		return Response(QuestionarioResponseSerializer(resultado).data, status=status.HTTP_200_OK)


class PerfilAPIView(APIView):
	permission_classes = [IsAuthenticated]

	@extend_schema(responses={status.HTTP_200_OK: PerfilResponseSerializer})
	def get(self, request):
		try:
			perfil = PerfilInvestidor.objects.get(usuario=request.user)
		except PerfilInvestidor.DoesNotExist as exc:
			raise NotFound('Perfil não encontrado.') from exc

		return Response(PerfilResponseSerializer(perfil).data, status=status.HTTP_200_OK)
