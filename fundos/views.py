from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema

from fundos.models import Fundo
from fundos.selectors import fundo_list, fundo_historico_list, fundo_carteira_recente
from fundos.serializers import FundoSerializer, FundoInformeDiarioSerializer, FundoCarteiraSerializer

class FundoListAPIView(APIView):
    permission_classes = [AllowAny]
    @extend_schema(responses={200: FundoSerializer(many=True)})
    def get(self, request):
        fundos = fundo_list()
        serializer = FundoSerializer(fundos, many=True)
        return Response(serializer.data)

class FundoHistoricoAPIView(APIView):
    permission_classes = [AllowAny]
    @extend_schema(responses={200: FundoInformeDiarioSerializer(many=True)})
    def get(self, request, cnpj):
        fundo = get_object_or_404(Fundo, cnpj=cnpj)
        historico = fundo_historico_list(fundo)
        serializer = FundoInformeDiarioSerializer(historico, many=True)
        return Response(serializer.data)

class FundoCarteiraAPIView(APIView):
    permission_classes = [AllowAny]
    @extend_schema(responses={200: FundoCarteiraSerializer})
    def get(self, request, cnpj):
        fundo = get_object_or_404(Fundo, cnpj=cnpj)
        carteira = fundo_carteira_recente(fundo)
        if not carteira:
            return Response({"detail": "Carteira não encontrada."}, status=status.HTTP_404_NOT_FOUND)
        serializer = FundoCarteiraSerializer(carteira)
        return Response(serializer.data)
