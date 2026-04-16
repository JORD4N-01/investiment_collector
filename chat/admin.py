from django.contrib import admin

from .models import HistoricoChat


@admin.register(HistoricoChat)
class HistoricoChatAdmin(admin.ModelAdmin):
	list_display = ('usuario', 'role', 'conteudo', 'criado_em')
	list_filter = ('role',)
	search_fields = ('usuario__username', 'usuario__email', 'conteudo')
