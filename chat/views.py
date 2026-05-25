from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.shortcuts import render
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from dashboard.selectors import get_profile_for_user

from .models import HistoricoChat
from .serializers import AssistenteRequestSerializer, AssistenteResponseSerializer
from .services_contexto import montar_contexto
from .services_groq import gerar_resposta
from .selectors import get_sidebar_messages


@login_required
def chat_view(request):
	"""Chat com IA (simulado/hardcoded inicialmente)."""
	profile_label = None
	if request.user.is_authenticated:
		profile_label = get_profile_for_user(user=request.user, session=request.session).get_tipo_display()

	page_context = request.GET.get('context') or 'default'

	return render(
		request,
		'chat/index.html',
		{
			'messages': get_sidebar_messages(user=request.user, profile_label=profile_label, page_context=page_context),
			'profile_label': profile_label,
		},
	)


@login_required
def reset_chat_view(request):
	"""Reseta o histórico do chat do usuário."""
	if request.method == 'POST':
		HistoricoChat.objects.filter(usuario=request.user).delete()
		return JsonResponse({'status': 'ok', 'message': 'Histórico limpo'})
	return JsonResponse({'status': 'error', 'message': 'Método não permitido'}, status=405)


class AssistenteAPIView(APIView):
	permission_classes = [IsAuthenticated]

	@extend_schema(
		request=AssistenteRequestSerializer,
		responses={status.HTTP_200_OK: AssistenteResponseSerializer},
	)
	def post(self, request):
		serializer = AssistenteRequestSerializer(data=request.data)
		serializer.is_valid(raise_exception=True)

		mensagem = serializer.validated_data['mensagem']
		contexto = montar_contexto(request.user, session=request.session)
		payload_contexto = serializer.validated_data.get('contexto') or {}
		if isinstance(payload_contexto, dict):
			payload_fundo = payload_contexto.get('fundo')
			if payload_fundo and not contexto.get('fundo'):
				contexto['fundo'] = payload_fundo
			payload_simulacao = payload_contexto.get('simulacao')
			if payload_simulacao:
				contexto['simulacao'] = payload_simulacao
		resposta = gerar_resposta(
			mensagem=mensagem,
			historico=serializer.validated_data.get('historico', []),
			contexto=contexto,
		)

		HistoricoChat.objects.bulk_create(
			[
				HistoricoChat(usuario=request.user, role=HistoricoChat.Role.USER, conteudo=mensagem),
				HistoricoChat(usuario=request.user, role=HistoricoChat.Role.ASSISTANT, conteudo=resposta),
			]
		)

		return Response({'resposta': resposta}, status=status.HTTP_200_OK)
