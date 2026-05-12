from __future__ import annotations

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction

from chat.models import HistoricoChat
from fundos.models import Fundo, FundoCarteira, FundoInformeDiario
from questionnaire.models import Opcao, PerfilInvestidor, Pergunta, RespostaQuestionario
from simulation.models import SimulacaoInvestimento


class Command(BaseCommand):
	help = "Seed unificado: carrega fixtures centralizadas e prepara o banco para testes."

	def add_arguments(self, parser):
		parser.add_argument(
			"--reset",
			action="store_true",
			help="Limpa todas as tabelas envolvidas antes de recarregar as fixtures.",
		)

	def _clear_seed_tables(self):
		"""Remove dados antigos para evitar duplicatas (idempotência por limpeza)."""
		User = get_user_model()

		HistoricoChat.objects.all().delete()
		FundoCarteira.objects.all().delete()
		FundoInformeDiario.objects.all().delete()
		Fundo.objects.all().delete()
		SimulacaoInvestimento.objects.all().delete()
		RespostaQuestionario.objects.all().delete()
		Opcao.objects.all().delete()
		Pergunta.objects.all().delete()
		PerfilInvestidor.objects.all().delete()
		User.objects.all().delete()

	@transaction.atomic
	def handle(self, *args, **options):
		reset: bool = bool(options.get("reset"))

		if reset:
			self.stdout.write("Limpando dados anteriores (--reset)...")
		else:
			self.stdout.write("Limpando dados anteriores...")
		self._clear_seed_tables()

		fixtures = [
			("usuários", "database/mock/users/usuarios.json"),
			("perfis", "database/mock/questionnaire/perfis.json"),
			("perguntas", "database/mock/questionnaire/perguntas.json"),
			("opções", "database/mock/questionnaire/opcoes.json"),
			("respostas", "database/mock/questionnaire/respostas.json"),
			("fundos", "database/mock/fundos/fundos.json"),
			("informes diários", "database/mock/fundos/informes_diarios.json"),
			("carteiras", "database/mock/fundos/carteiras.json"),
			("simulações", "database/mock/simulation/simulacoes.json"),
			("histórico", "database/mock/chat/historico.json"),
		]

		total = len(fixtures)
		for idx, (label, path) in enumerate(fixtures, start=1):
			self.stdout.write(f"[{idx}/{total}] Carregando {label}...")
			call_command("loaddata", path, verbosity=0)

		self.stdout.write(self.style.SUCCESS("✓ Seed completo. Banco pronto para testes."))
