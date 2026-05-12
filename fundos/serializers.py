from rest_framework import serializers
from fundos.models import Fundo, FundoInformeDiario, FundoCarteira


class FundoListItemSerializer(serializers.ModelSerializer):
    rentabilidade_12m = serializers.DecimalField(max_digits=10, decimal_places=4, required=False, allow_null=True)
    tem_carteira = serializers.BooleanField(required=False)

    class Meta:
        model = Fundo
        fields = ['cnpj', 'nome', 'classe', 'subclasse', 'rentabilidade_12m', 'tem_carteira']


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
    class Meta:
        model = FundoCarteira
        fields = ['competencia', 'itens']
