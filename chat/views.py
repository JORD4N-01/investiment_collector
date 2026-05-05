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


def chat_view(request):
	"""Chat com IA (simulado/hardcoded inicialmente)."""
	profile_label = None
	if request.user.is_authenticated:
		profile_label = get_profile_for_user(user=request.user, session=request.session).get_tipo_display()

	return render(
		request,
		'chat/index.html',
		{
			'messages': get_sidebar_messages(user=request.user, profile_label=profile_label),
			'profile_label': profile_label,
		},
	)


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
