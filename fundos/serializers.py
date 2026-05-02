from rest_framework import serializers
from fundos.models import Fundo, FundoInformeDiario, FundoCarteira


class FundoListItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = Fundo
        fields = ['cnpj', 'nome', 'classe', 'subclasse']


class FundoDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = Fundo
        fields = ['cnpj', 'nome', 'classe', 'subclasse', 'administrador', 'gestor']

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
