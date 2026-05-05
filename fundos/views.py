from datetime import date

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
import re

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import (
    OpenApiParameter,
    OpenApiTypes,
    extend_schema,
    inline_serializer,
)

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

    @extend_schema(
        parameters=[
            OpenApiParameter(name='classe', type=OpenApiTypes.STR, required=False),
            OpenApiParameter(name='subclasse', type=OpenApiTypes.STR, required=False),
            OpenApiParameter(name='q', type=OpenApiTypes.STR, required=False),
        ],
        responses={
            200: inline_serializer(
                name='FundoListResponse',
                fields={
                    'count': OpenApiTypes.INT,
                    'results': FundoListItemSerializer(many=True),
                },
            )
        },
    )
    def get(self, request):
        classe = request.query_params.get('classe') or None
        subclasse = request.query_params.get('subclasse') or None
        q = request.query_params.get('q') or None

        fundos = fundo_list(classe=classe, subclasse=subclasse, q=q)
        data = FundoListItemSerializer(fundos, many=True).data
        return Response({'count': len(data), 'results': data})


def _normalize_cnpj(raw_cnpj: str) -> str:
    return re.sub(r"\D", "", raw_cnpj or "")


def _get_fundo_or_404(cnpj: str) -> Fundo:
    # Try exact match first, then a digits-only version for formatted inputs.
    try:
        return Fundo.objects.get(cnpj=cnpj)
    except Fundo.DoesNotExist:
        normalized = _normalize_cnpj(cnpj)
        if normalized and normalized != cnpj:
            return get_object_or_404(Fundo, cnpj=normalized)
        return get_object_or_404(Fundo, cnpj=cnpj)


class FundoDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: FundoDetailSerializer})
    def get(self, request, cnpj):
        fundo = _get_fundo_or_404(cnpj)
        return Response(FundoDetailSerializer(fundo).data)

class FundoHistoricoAPIView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        parameters=[
            OpenApiParameter(name='inicio', type=OpenApiTypes.DATE, required=False),
            OpenApiParameter(name='fim', type=OpenApiTypes.DATE, required=False),
        ],
        responses={
            200: inline_serializer(
                name='FundoHistoricoResponse',
                fields={
                    'cnpj': OpenApiTypes.STR,
                    'inicio': OpenApiTypes.STR,
                    'fim': OpenApiTypes.STR,
                    'series': inline_serializer(
                        name='FundoHistoricoSerieItem',
                        fields={
                            'data': OpenApiTypes.DATE,
                            'valor_cota': OpenApiTypes.NUMBER,
                            'patrimonio_liquido': OpenApiTypes.NUMBER,
                        },
                        many=True,
                    ),
                },
            )
        },
    )
    def get(self, request, cnpj):
        fundo = _get_fundo_or_404(cnpj)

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

    @extend_schema(
        parameters=[OpenApiParameter(name='competencia', type=OpenApiTypes.STR, required=False)],
        responses={
            200: inline_serializer(
                name='FundoCarteiraResponse',
                fields={
                    'cnpj': OpenApiTypes.STR,
                    'competencia': OpenApiTypes.STR,
                    'itens': OpenApiTypes.OBJECT,
                },
            )
        },
    )
    def get(self, request, cnpj):
        fundo = _get_fundo_or_404(cnpj)

        competencia = request.query_params.get('competencia') or None
        carteira = None
        if competencia:
            carteira = fundo_carteira_por_competencia(fundo=fundo, competencia=competencia)
        else:
            carteira = fundo_carteira_recente(fundo=fundo)

        if not carteira:
            return Response({'cnpj': fundo.cnpj, 'competencia': competencia, 'itens': []})

        payload = FundoCarteiraSerializer(carteira).data
        return Response({'cnpj': fundo.cnpj, 'competencia': payload['competencia'], 'itens': payload['itens']})
