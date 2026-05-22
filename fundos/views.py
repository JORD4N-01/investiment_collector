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
    FundoCarteiraSerializer,
)


MONTH_ABBR = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']


def _format_periodo(inicio: date | None, fim: date | None) -> str:
    if not inicio or not fim:
        return ''
    start_label = MONTH_ABBR[inicio.month - 1]
    end_label = MONTH_ABBR[fim.month - 1]
    if inicio.year == fim.year:
        if inicio.month == fim.month:
            return f"{start_label} {inicio.year}"
        return f"{start_label}-{end_label} {inicio.year}"
    return f"{start_label} {inicio.year}-{end_label} {fim.year}"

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
                    'variacao_total': OpenApiTypes.NUMBER,
                    'periodo': OpenApiTypes.STR,
                    'series': inline_serializer(
                        name='FundoHistoricoSerieItem',
                        fields={
                            'data': OpenApiTypes.DATE,
                            'valor_cota': OpenApiTypes.NUMBER,
                            'normalizado': OpenApiTypes.NUMBER,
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
        series = []
        first_cota = None
        first_date = None
        last_cota = None
        last_date = None

        for item in historico:
            valor_cota = float(item.valor_cota)
            if first_cota is None:
                first_cota = valor_cota
                first_date = item.data
            last_cota = valor_cota
            last_date = item.data

            normalizado = None
            if first_cota:
                normalizado = round((valor_cota / first_cota) * 100, 2)

            series.append({
                'data': item.data,
                'valor_cota': valor_cota,
                'normalizado': normalizado,
            })

        variacao_total = None
        if first_cota and last_cota is not None:
            variacao_total = round(((last_cota - first_cota) / first_cota) * 100, 2)

        periodo = _format_periodo(first_date, last_date)

        return Response({
            'cnpj': fundo.cnpj,
            'variacao_total': variacao_total,
            'periodo': periodo,
            'series': series,
        })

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
