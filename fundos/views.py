from datetime import date

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema

from fundos.models import Fundo
from fundos.selectors import (
    fundo_list,
    fundo_historico_list,
    fundo_carteira_recente,
    fundo_carteira_por_competencia,
)
from fundos.serializers import (
    FundoListItemSerializer,
    FundoDetailSerializer,
    FundoInformeDiarioSerializer,
    FundoCarteiraSerializer,
)

class FundoListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: FundoListItemSerializer(many=True)})
    def get(self, request):
        classe = request.query_params.get('classe') or None
        subclasse = request.query_params.get('subclasse') or None
        q = request.query_params.get('q') or None

        fundos = fundo_list(classe=classe, subclasse=subclasse, q=q)
        data = FundoListItemSerializer(fundos, many=True).data
        return Response({'count': len(data), 'results': data})


class FundoDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: FundoDetailSerializer})
    def get(self, request, cnpj):
        fundo = get_object_or_404(Fundo, cnpj=cnpj)
        return Response(FundoDetailSerializer(fundo).data)

class FundoHistoricoAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: FundoInformeDiarioSerializer(many=True)})
    def get(self, request, cnpj):
        fundo = get_object_or_404(Fundo, cnpj=cnpj)

        inicio = request.query_params.get('inicio') or None
        fim = request.query_params.get('fim') or None

        # valida formato basico (YYYY-MM-DD)
        try:
            if inicio:
                date.fromisoformat(inicio)
            if fim:
                date.fromisoformat(fim)
        except ValueError as exc:
            raise ValidationError({'inicio': ['Data inválida. Use YYYY-MM-DD.'], 'fim': ['Data inválida. Use YYYY-MM-DD.']}) from exc

        historico = fundo_historico_list(fundo=fundo, inicio=inicio, fim=fim)
        series = [
            {
                'data': item.data,
                'valor_cota': item.valor_cota,
                'patrimonio_liquido': item.patrimonio_liquido,
            }
            for item in historico
        ]

        return Response({'cnpj': fundo.cnpj, 'inicio': inicio, 'fim': fim, 'series': series})

class FundoCarteiraAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: FundoCarteiraSerializer})
    def get(self, request, cnpj):
        fundo = get_object_or_404(Fundo, cnpj=cnpj)

        competencia = request.query_params.get('competencia') or None
        carteira = None
        if competencia:
            carteira = fundo_carteira_por_competencia(fundo=fundo, competencia=competencia)
        else:
            carteira = fundo_carteira_recente(fundo=fundo)

        if not carteira:
            return Response({'detail': 'Carteira não encontrada.'}, status=status.HTTP_404_NOT_FOUND)

        payload = FundoCarteiraSerializer(carteira).data
        return Response({'cnpj': fundo.cnpj, 'competencia': payload['competencia'], 'itens': payload['itens']})
