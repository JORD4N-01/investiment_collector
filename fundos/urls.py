from django.urls import path
from fundos.views import FundoListAPIView, FundoHistoricoAPIView, FundoCarteiraAPIView

urlpatterns = [
    path('', FundoListAPIView.as_view(), name='fundo-list'),
    path('<str:cnpj>/historico/', FundoHistoricoAPIView.as_view(), name='fundo-historico'),
    path('<str:cnpj>/carteira/', FundoCarteiraAPIView.as_view(), name='fundo-carteira'),
]
