from datetime import timedelta
from statistics import pstdev

from rest_framework import serializers
from fundos.models import Fundo, FundoInformeDiario, FundoCarteira


def _parse_float(value):
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    raw = str(value).strip().replace('%', '')
    if not raw:
        return None
    if ',' in raw and '.' in raw:
        raw = raw.replace('.', '').replace(',', '.')
    elif ',' in raw:
        raw = raw.replace(',', '.')
    try:
        return float(raw)
    except ValueError:
        return None


class FundoListItemSerializer(serializers.ModelSerializer):
    rentabilidade_12m = serializers.SerializerMethodField()
    volatilidade = serializers.SerializerMethodField()
    tem_carteira = serializers.BooleanField(required=False)

    def _get_metrics(self, obj: Fundo) -> dict[str, object | None]:
        cache = getattr(self, '_metrics_cache', None)
        if cache is None:
            cache = {}
            self._metrics_cache = cache

        if obj.pk in cache:
            return cache[obj.pk]

        latest = (
            FundoInformeDiario.objects
            .filter(fundo=obj)
            .order_by('-data')
            .only('data', 'valor_cota')
            .first()
        )

        rentabilidade = None
        volatilidade = 'Indisponível'

        if latest and latest.valor_cota is not None:
            start_12m = latest.data - timedelta(days=365)
            base_12m = (
                FundoInformeDiario.objects
                .filter(fundo=obj, data__gte=start_12m)
                .order_by('data')
                .only('data', 'valor_cota')
                .first()
            )
            if base_12m and base_12m.valor_cota and base_12m.data != latest.data:
                rent = (latest.valor_cota - base_12m.valor_cota) / base_12m.valor_cota * 100
                rentabilidade = round(float(rent), 1)

            start_3m = latest.data - timedelta(days=90)
            recent = (
                FundoInformeDiario.objects
                .filter(fundo=obj, data__gte=start_3m)
                .order_by('data')
                .values_list('valor_cota', flat=True)
            )
            valores = [float(v) if v is not None else None for v in recent]
            retornos = []
            ultimo_valor = None
            for valor in valores:
                if valor is None:
                    continue
                if ultimo_valor is not None and ultimo_valor != 0:
                    retornos.append(valor / ultimo_valor - 1)
                ultimo_valor = valor

            if len(retornos) >= 2:
                desvio = pstdev(retornos)
                if desvio < 0.005:
                    volatilidade = 'Baixa'
                elif desvio < 0.015:
                    volatilidade = 'Média'
                else:
                    volatilidade = 'Alta'

        payload = {'rentabilidade_12m': rentabilidade, 'volatilidade': volatilidade}
        cache[obj.pk] = payload
        return payload

    def get_rentabilidade_12m(self, obj: Fundo):
        return self._get_metrics(obj)['rentabilidade_12m']

    def get_volatilidade(self, obj: Fundo):
        return self._get_metrics(obj)['volatilidade']

    class Meta:
        model = Fundo
        fields = ['cnpj', 'nome', 'classe', 'subclasse', 'rentabilidade_12m', 'volatilidade', 'tem_carteira']


class FundoDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = Fundo
        fields = ['cnpj', 'nome', 'classe', 'subclasse', 'administrador', 'gestor', 'rentabilidade_12m']

class FundoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Fundo
        fields = [
            'cnpj', 'nome', 'classe', 'subclasse', 
            'administrador', 'gestor', 'situacao', 
            'tipo_anbima', 'rentabilidade_12m'
        ]

class FundoInformeDiarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = FundoInformeDiario
        fields = ['data', 'valor_cota', 'patrimonio_liquido', 'nr_cotistas']

class FundoCarteiraSerializer(serializers.ModelSerializer):
    itens = serializers.SerializerMethodField()

    def get_itens(self, obj: FundoCarteira):
        itens = obj.itens or []
        normalizados = []
        outros_total = 0.0

        for item in itens:
            if not isinstance(item, dict):
                continue
            percentual = _parse_float(item.get('PC_COMPOSICAO_CARTEIRA'))
            if percentual is None:
                percentual = _parse_float(item.get('percentual'))
            if percentual is None:
                continue

            categoria = (
                item.get('categoria')
                or item.get('tipo_ativo')
                or item.get('classe')
                or item.get('TP_ATIVO')
                or 'Outros'
            )

            if percentual < 3.0:
                outros_total += percentual
            else:
                normalizados.append({'categoria': categoria, 'percentual': round(percentual, 2)})

        if outros_total > 0:
            merged = False
            for existing in normalizados:
                if str(existing.get('categoria', '')).lower() == 'outros':
                    existing['percentual'] = round(existing['percentual'] + outros_total, 2)
                    merged = True
                    break
            if not merged:
                normalizados.append({'categoria': 'Outros', 'percentual': round(outros_total, 2)})

        normalizados.sort(key=lambda item: item['percentual'], reverse=True)
        return normalizados

    class Meta:
        model = FundoCarteira
        fields = ['competencia', 'itens']
