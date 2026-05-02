from django.urls import path
from fundos.views import FundoListAPIView, FundoDetailAPIView, FundoHistoricoAPIView, FundoCarteiraAPIView

urlpatterns = [
    path('', FundoListAPIView.as_view(), name='fundo-list'),
    path('<path:cnpj>/historico/', FundoHistoricoAPIView.as_view(), name='fundo-historico'),
    path('<path:cnpj>/carteira/', FundoCarteiraAPIView.as_view(), name='fundo-carteira'),
    path('<path:cnpj>/', FundoDetailAPIView.as_view(), name='fundo-detail'),
]
