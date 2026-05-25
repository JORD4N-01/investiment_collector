from __future__ import annotations

from decimal import Decimal

from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render
from django.urls import reverse
from django.views.decorators.http import require_POST
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from chat.selectors import get_sidebar_messages
from dashboard.selectors import get_dashboard_context, get_profile_for_user
from .forms import SimulationSaveForm
from .models import SimulacaoInvestimento
from .serializers import SimuladorRequestSerializer, SimuladorResponseSerializer
from .services import calcular_simulacao, project_final_value


def _prefill_from_request(request) -> dict:
	def _get_decimal(key: str, default: str) -> str:
		raw = (request.GET.get(key) or '').strip()
		return raw if raw else default

	def _get_int(key: str, default: int) -> int:
		raw = (request.GET.get(key) or '').strip()
		try:
			value = int(raw)
		except ValueError:
			return default
		return value

	tipo = (request.GET.get('tipo_investimento') or 'renda_fixa').strip() or 'renda_fixa'
	if tipo not in {'renda_fixa', 'acoes', 'fundos'}:
		tipo = 'renda_fixa'

	cnpj_fundo = (request.GET.get('cnpj_fundo') or '').strip()
	prazo_meses = _get_int('prazo_meses', 12)

	return {
		'valor_inicial': _get_decimal('valor_inicial', '1000'),
		'aporte_mensal': _get_decimal('aporte_mensal', '200'),
		'prazo_meses': prazo_meses,
		'prazo_anos': prazo_meses // 12,
		'prazo_meses_resto': prazo_meses % 12,
		'tipo_investimento': tipo,
		'cnpj_fundo': cnpj_fundo,
	}


def _prefill_from_post(request) -> dict:
	valor_inicial = (request.POST.get('valor_inicial') or '').strip() or '1000'
	aporte_mensal = (request.POST.get('aporte_mensal') or '').strip() or '200'
	try:
		prazo_meses = int((request.POST.get('prazo_meses') or '').strip() or 12)
	except ValueError:
		prazo_meses = 12

	tipo = (request.POST.get('tipo_investimento') or 'renda_fixa').strip() or 'renda_fixa'
	if tipo not in {'renda_fixa', 'acoes', 'fundos'}:
		tipo = 'renda_fixa'

	cnpj_fundo = (request.POST.get('cnpj_fundo') or '').strip()

	return {
		'valor_inicial': valor_inicial,
		'aporte_mensal': aporte_mensal,
		'prazo_meses': prazo_meses,
		'prazo_anos': prazo_meses // 12,
		'prazo_meses_resto': prazo_meses % 12,
		'tipo_investimento': tipo,
		'cnpj_fundo': cnpj_fundo,
	}


@login_required
def simulation_view(request):
	"""Tela do simulador.

	A simulação em si é feita no frontend (JS), conforme o documento de TODO.
	"""
	prefill = _prefill_from_request(request)
	user_context = get_dashboard_context(user=request.user, session=request.session)
	profile = get_profile_for_user(user=request.user, session=request.session)
	simulador_messages = get_sidebar_messages(
		user=request.user,
		profile_label=profile.get_tipo_display(),
		page_context='simulador',
	)
	context = {
		'prefill': prefill,
		'user_first_name': user_context['user_first_name'],
		'investor_profile': user_context['investor_profile'],
		'investor_profile_type': user_context['investor_profile_type'],
		'investor_score': user_context['investor_score'],
		'messages': simulador_messages,
	}
	return render(request, 'simulation/index.html', context)


@login_required
@require_POST
def save_simulation_view(request):
	form = SimulationSaveForm(request.POST)
	if not form.is_valid():
		prefill = _prefill_from_post(request)
		return render(request, 'simulation/index.html', {'prefill': prefill, 'save_form': form})

	SimulacaoInvestimento.objects.create(
		usuario=request.user,
		fundo=form.cleaned_data.get('fundo'),
		valor_inicial=form.cleaned_data['valor_inicial'],
		aporte_mensal=form.cleaned_data['aporte_mensal'],
		prazo_meses=form.cleaned_data['prazo_meses'],
		tipo_investimento=form.cleaned_data['tipo_investimento'],
		taxa_anual=form.cleaned_data['taxa_anual'],
		valor_final=form.cleaned_data['valor_final'],
	)

	return redirect(f"{reverse('simulation:history')}?saved=1")


@login_required
def history_view(request):
	simulations_qs = SimulacaoInvestimento.objects.filter(usuario=request.user).order_by('-criado_em', '-id')

	type_label = {
		'renda_fixa': 'Renda fixa',
		'acoes': 'Renda variável',
		'fundos': 'Misto',
	}

	simulations = []
	for s in simulations_qs[:50]:
		valor_final = s.valor_final
		if not valor_final or valor_final == Decimal('0.00'):
			valor_final = project_final_value(
				valor_inicial=s.valor_inicial,
				aporte_mensal=s.aporte_mensal,
				prazo_meses=s.prazo_meses,
				taxa_anual_percent=s.taxa_anual,
			)
		contrib = (s.valor_inicial or Decimal('0.00')) + (s.aporte_mensal or Decimal('0.00')) * Decimal(s.prazo_meses)
		juros = valor_final - contrib

		simulations.append(
			{
				'obj': s,
				'tipo_label': type_label.get(s.tipo_investimento, s.tipo_investimento),
				'valor_final_calc': valor_final,
				'valor_contrib': contrib,
				'valor_juros': juros,
			}
		)

	return render(request, 'simulation/history.html', {'simulations': simulations, 'saved': request.GET.get('saved') == '1'})


class SimuladorAPIView(APIView):
	permission_classes = [IsAuthenticated]

	@extend_schema(
		request=SimuladorRequestSerializer,
		responses={status.HTTP_200_OK: SimuladorResponseSerializer},
	)
	def post(self, request):
		serializer = SimuladorRequestSerializer(data=request.data)
		serializer.is_valid(raise_exception=True)

		resultado = calcular_simulacao(
			usuario=request.user,
			valor_inicial=serializer.validated_data['valor_inicial'],
			aporte_mensal=serializer.validated_data['aporte_mensal'],
			prazo_meses=serializer.validated_data['prazo_meses'],
			cnpj_fundo=serializer.validated_data.get('cnpj_fundo'),
		)

		return Response(SimuladorResponseSerializer(resultado).data, status=status.HTTP_200_OK)
