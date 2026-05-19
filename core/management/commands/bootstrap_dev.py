from __future__ import annotations

from typing import Any

from django.core.management import BaseCommand, call_command


class Command(BaseCommand):
    help = "Bootstrap dev: migrate, importar CVM e (opcional) seed de dados."

    def add_arguments(self, parser: Any) -> None:
        parser.add_argument(
            "--meses",
            type=int,
            default=12,
            help="Numero de meses para importar informes (padrao: 12).",
        )
        parser.add_argument(
            "--force",
            action="store_true",
            default=False,
            help="Reimporta CVM mesmo que ja existam registros.",
        )
        parser.add_argument(
            "--runserver",
            action="store_true",
            default=False,
            help="Inicia o runserver ao final do bootstrap.",
        )

    def handle(self, *args: Any, **options: Any) -> None:
        meses = int(options.get("meses") or 12)
        force = bool(options.get("force"))
        runserver = bool(options.get("runserver"))

        self.stdout.write(self.style.MIGRATE_HEADING("\n=== Bootstrap Dev ===\n"))
        self.stdout.write("[1/3] Migrando banco...")
        call_command("migrate", interactive=False)

        self.stdout.write("[2/3] Importando CVM...")
        call_command("importar_cvm", meses=meses, force=force)

        self.stdout.write("[3/3] Dados reais importados.")

        self.stdout.write(self.style.SUCCESS("\n[OK] Bootstrap concluido.\n"))

        if runserver:
            self.stdout.write("Iniciando runserver...")
            call_command("runserver")
