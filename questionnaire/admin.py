from django.contrib import admin

from .models import Opcao, PerfilInvestidor, Pergunta, RespostaQuestionario


@admin.register(PerfilInvestidor)
class PerfilInvestidorAdmin(admin.ModelAdmin):
	list_display = ('usuario', 'tipo', 'score', 'criado_em', 'atualizado_em')
	list_filter = ('tipo',)
	search_fields = ('usuario__username', 'usuario__email')


class OpcaoInline(admin.TabularInline):
	model = Opcao
	extra = 0


@admin.register(Pergunta)
class PerguntaAdmin(admin.ModelAdmin):
	list_display = ('ordem', 'categoria', 'texto', 'ativa')
	list_filter = ('categoria', 'ativa')
	search_fields = ('texto',)
	ordering = ('ordem', 'id')
	inlines = [OpcaoInline]


@admin.register(Opcao)
class OpcaoAdmin(admin.ModelAdmin):
	list_display = ('pergunta', 'texto', 'pontuacao')
	list_filter = ('pergunta__categoria',)
	search_fields = ('texto',)


@admin.register(RespostaQuestionario)
class RespostaQuestionarioAdmin(admin.ModelAdmin):
	list_display = ('usuario', 'pergunta', 'opcao', 'respondido_em')
	list_filter = ('pergunta__categoria',)
	search_fields = ('usuario__username', 'usuario__email', 'pergunta__texto', 'opcao__texto')
