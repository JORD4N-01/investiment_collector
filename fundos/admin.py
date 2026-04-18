from django.contrib import admin

from .models import Fundo, FundoCarteira, FundoInformeDiario


@admin.register(Fundo)
class FundoAdmin(admin.ModelAdmin):
    list_display = ('id', 'cnpj', 'nome', 'classe', 'situacao', 'atualizado_em')
    search_fields = ('cnpj', 'nome', 'classe', 'subclasse')
    list_filter = ('situacao', 'classe', 'subclasse')


@admin.register(FundoInformeDiario)
class FundoInformeDiarioAdmin(admin.ModelAdmin):
    list_display = ('id', 'fundo', 'data', 'valor_cota', 'patrimonio_liquido', 'nr_cotistas')
    search_fields = ('fundo__cnpj', 'fundo__nome')
    list_filter = ('data',)


@admin.register(FundoCarteira)
class FundoCarteiraAdmin(admin.ModelAdmin):
    list_display = ('id', 'fundo', 'competencia')
    search_fields = ('fundo__cnpj', 'fundo__nome', 'competencia')
