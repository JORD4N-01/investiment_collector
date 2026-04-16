from django.contrib import admin

from .models import Fundo, FundoCarteira, FundoInformeDiario


@admin.register(Fundo)
class FundoAdmin(admin.ModelAdmin):
	list_display = ('cnpj', 'nome', 'classe', 'subclasse')
	search_fields = ('cnpj', 'nome')
	list_filter = ('classe', 'subclasse')


@admin.register(FundoInformeDiario)
class FundoInformeDiarioAdmin(admin.ModelAdmin):
	list_display = ('fundo', 'data', 'valor_cota', 'patrimonio_liquido')
	list_filter = ('data',)
	search_fields = ('fundo__cnpj', 'fundo__nome')


@admin.register(FundoCarteira)
class FundoCarteiraAdmin(admin.ModelAdmin):
	list_display = ('fundo', 'competencia')
	search_fields = ('fundo__cnpj', 'fundo__nome')
	list_filter = ('competencia',)
