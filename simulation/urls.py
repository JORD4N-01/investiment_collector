from django.urls import path

from . import views

app_name = 'simulation'

urlpatterns = [
    path('simulador/', views.simulation_view, name='index'),
    path('simulador/salvar/', views.save_simulation_view, name='save'),
    path('historico/', views.history_view, name='history'),
]
