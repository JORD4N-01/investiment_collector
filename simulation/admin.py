from django.contrib import admin

from .models import SimulacaoInvestimento


@admin.register(SimulacaoInvestimento)
class SimulacaoInvestimentoAdmin(admin.ModelAdmin):
	list_display = (
		'usuario',
		'tipo_investimento',
		'valor_inicial',
		'aporte_mensal',
		'prazo_meses',
		'taxa_anual',
		'valor_final',
		'criado_em',
	)
	list_filter = ('tipo_investimento',)
	search_fields = ('usuario__username', 'usuario__email')
