from django.urls import path

from . import views

app_name = 'questionnaire'

urlpatterns = [
    path('questionario/', views.questionnaire_view, name='form'),
    path('resultado/', views.result_view, name='result'),
]
