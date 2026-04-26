from django.urls import path

from . import views

app_name = 'core'

urlpatterns = [
    path('', views.home, name='home'),
    path('sobre/', views.sobre, name='sobre'),
    path('funcionalidades/', views.funcionalidades, name='funcionalidades'),
    path('como-funciona/', views.como_funciona, name='como_funciona'),
]
