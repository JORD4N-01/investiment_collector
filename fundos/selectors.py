from django.db.models import QuerySet
from fundos.models import Fundo, FundoInformeDiario, FundoCarteira

def fundo_list() -> QuerySet[Fundo]:
    return Fundo.objects.all().order_by('nome')

def fundo_get_by_cnpj(cnpj: str) -> Fundo:
    return Fundo.objects.get(cnpj=cnpj)

def fundo_historico_list(fundo: Fundo) -> QuerySet[FundoInformeDiario]:
    return fundo.informes_diarios.all().order_by('data')

def fundo_carteira_recente(fundo: Fundo) -> FundoCarteira | None:
    return fundo.carteiras.all().order_by('-competencia').first()
