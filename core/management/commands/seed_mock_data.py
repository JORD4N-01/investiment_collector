from __future__ import annotations

from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction

from chat.models import HistoricoChat
from questionnaire.models import Opcao, PerfilInvestidor, Pergunta, RespostaQuestionario
from simulation.models import SimulacaoInvestimento


class Command(BaseCommand):
	help = "Cria/atualiza mock data para testes locais (idempotente)."

	def add_arguments(self, parser):
		parser.add_argument(
			"--email",
			type=str,
			default="tester@example.com",
			help="E-mail do usuário de teste.",
		)
		parser.add_argument(
			"--password",
			type=str,
			default="tester123",
			help="Senha do usuário de teste.",
		)

	@transaction.atomic
	def handle(self, *args, **options):
		email: str = options["email"]
		password: str = options["password"]

		self.stdout.write("Carregando fixtures de questionário...")
		# Padrão: 1 arquivo por entidade (facilita manutenção)
		call_command("loaddata", "questionnaire/perguntas.json", verbosity=0)
		call_command("loaddata", "questionnaire/opcoes.json", verbosity=0)

		User = get_user_model()
		user, created = User.objects.get_or_create(
			email=email,
			defaults={
				"username": email.split("@", 1)[0],
			},
		)
		if created:
			user.set_password(password)
			user.save(update_fields=["password"])

		# Respostas: escolhe sempre a opção de pontuação intermediária (5), quando existir.
		score = 0
		for pergunta in Pergunta.objects.filter(ativa=True).order_by("ordem", "id"):
			opcao = (
				Opcao.objects.filter(pergunta=pergunta, pontuacao=5).order_by("id").first()
				or Opcao.objects.filter(pergunta=pergunta).order_by("pontuacao", "id").first()
			)
			if not opcao:
				continue

			score += int(opcao.pontuacao)
			RespostaQuestionario.objects.update_or_create(
				usuario=user,
				pergunta=pergunta,
				defaults={"opcao": opcao},
			)

		if score <= 30:
			tipo = PerfilInvestidor.Tipo.CONSERVADOR
		elif score <= 60:
			tipo = PerfilInvestidor.Tipo.MODERADO
		else:
			tipo = PerfilInvestidor.Tipo.ARROJADO

		PerfilInvestidor.objects.update_or_create(
			usuario=user,
			defaults={"tipo": tipo, "score": score},
		)

		SimulacaoInvestimento.objects.get_or_create(
			usuario=user,
			tipo_investimento="renda_fixa",
			prazo_meses=12,
			defaults={
				"valor_inicial": Decimal("1000.00"),
				"aporte_mensal": Decimal("200.00"),
				"taxa_anual": Decimal("8.00"),
				"valor_final": Decimal("0.00"),
			},
		)

		# Apenas cria um pequeno histórico se ainda não houver nada para o usuário.
		if not HistoricoChat.objects.filter(usuario=user).exists():
			HistoricoChat.objects.bulk_create(
				[
					HistoricoChat(usuario=user, role=HistoricoChat.Role.USER, conteudo="Olá!"),
					HistoricoChat(
						usuario=user,
						role=HistoricoChat.Role.ASSISTANT,
						conteudo="Oi! Posso explicar conceitos como CDI, IPCA e diversificação (educativo).",
					),
					HistoricoChat(
						usuario=user,
						role=HistoricoChat.Role.USER,
						conteudo="O que é CDI?",
					),
					HistoricoChat(
						usuario=user,
						role=HistoricoChat.Role.ASSISTANT,
						conteudo=(
							"CDI é uma taxa de referência do mercado interbancário, usada como base para comparar "
							"retornos de produtos de renda fixa (explicação educativa)."
						),
					),
				]
			)

		self.stdout.write(self.style.SUCCESS("Mock data pronto. Usuário: %s" % email))
