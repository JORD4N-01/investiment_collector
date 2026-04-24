from django.urls import include, path

from chat.views import AssistenteAPIView
from questionnaire.views import PerfilAPIView, QuestionarioAPIView
from simulation.views import SimuladorAPIView

urlpatterns = [
    path('questionario/', QuestionarioAPIView.as_view(), name='api-questionario'),
    path('perfil/', PerfilAPIView.as_view(), name='api-perfil'),
    path('simulador/', SimuladorAPIView.as_view(), name='api-simulador'),
    path('assistente/', AssistenteAPIView.as_view(), name='api-assistente'),
    path('fundos/', include('fundos.urls')),
]