from django.db.models import Exists, OuterRef, QuerySet
from fundos.models import Fundo, FundoInformeDiario, FundoCarteira

def fundo_list(*, classe: str | None = None, subclasse: str | None = None, q: str | None = None) -> QuerySet[Fundo]:
    qs = Fundo.objects.all().annotate(
        tem_carteira=Exists(FundoCarteira.objects.filter(fundo_id=OuterRef('pk'))),
    )
    if classe:
        qs = qs.filter(classe__iexact=classe)
    if subclasse:
        qs = qs.filter(subclasse__iexact=subclasse)
    if q:
        qs = qs.filter(nome__icontains=q)
    return qs.order_by('nome')

def fundo_get_by_cnpj(cnpj: str) -> Fundo:
    return Fundo.objects.get(cnpj=cnpj)

def fundo_historico_list(
    *, fundo: Fundo, inicio: str | None = None, fim: str | None = None
) -> QuerySet[FundoInformeDiario]:
    qs = fundo.informes_diarios.all()
    if inicio:
        qs = qs.filter(data__gte=inicio)
    if fim:
        qs = qs.filter(data__lte=fim)
    return qs.order_by('data')

def fundo_carteira_recente(*, fundo: Fundo) -> FundoCarteira | None:
    return fundo.carteiras.all().order_by('-competencia').first()


def fundo_carteira_por_competencia(*, fundo: Fundo, competencia: str) -> FundoCarteira | None:
    return fundo.carteiras.filter(competencia=competencia).first()
