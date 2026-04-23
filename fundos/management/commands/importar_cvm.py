"""
importar_cvm.py
Management command que baixa dados abertos da CVM e popula o banco.

Uso:
    python manage.py importar_cvm               # últimos 3 meses
    python manage.py importar_cvm --meses 6    # últimos 6 meses
    python manage.py importar_cvm --force       # reimporta mesmo se já existir
"""
from __future__ import annotations

import math
from typing import Any

import requests
from django.core.management.base import BaseCommand, CommandError

from fundos.models import Fundo, FundoCarteira, FundoInformeDiario
from fundos.services_cvm import baixar_csv, baixar_zip_csv, ultimos_n_meses

# ---------------------------------------------------------------------------
# URLs base
# ---------------------------------------------------------------------------
BASE_CAD = "https://dados.cvm.gov.br/dados/FI/CAD/DADOS"
BASE_INF = "https://dados.cvm.gov.br/dados/FI/DOC/INF_DIARIO/DADOS"
BASE_CDA = "https://dados.cvm.gov.br/dados/FI/DOC/CDA/DADOS"

TIPOS_FUNDO = {"FI", "FIA", "FIM"}
SITUACAO_ATIVA = "EM FUNCIONAMENTO NORMAL"
LOTE = 500


class Command(BaseCommand):
    help = "Baixa dados da CVM e popula o banco: cadastro, informe diário e carteira."

    # ------------------------------------------------------------------
    # Argumentos
    # ------------------------------------------------------------------
    def add_arguments(self, parser: Any) -> None:
        parser.add_argument(
            "--meses",
            type=int,
            default=3,
            help="Número de meses de informe diário a importar (padrão: 3).",
        )
        parser.add_argument(
            "--force",
            action="store_true",
            default=False,
            help="Reimporta registros mesmo que já existam no banco.",
        )

    # ------------------------------------------------------------------
    # Entry point
    # ------------------------------------------------------------------
    def handle(self, *args: Any, **options: Any) -> None:
        n_meses: int = options["meses"]
        force: bool = options["force"]

        self.stdout.write(self.style.MIGRATE_HEADING("\n=== Importação CVM ===\n"))

        # Etapa 1 – Cadastro
        cnpjs_importados = self._importar_cadastro(force)

        # Etapa 2 – Informe diário
        self._importar_informe_diario(n_meses, cnpjs_importados, force)

        # Etapa 3 – Carteira
        self._importar_carteira(cnpjs_importados, force)

        self.stdout.write(self.style.SUCCESS("\n✓ Importação concluída.\n"))

    # ------------------------------------------------------------------
    # Etapa 1 — Cadastro de fundos
    # ------------------------------------------------------------------
    def _importar_cadastro(self, force: bool) -> set[str]:
        self.stdout.write("  Baixando cadastro de fundos...")

        urls = {
            "registro_fundo": f"{BASE_CAD}/registro_fundo.csv",
            "registro_classe": f"{BASE_CAD}/registro_classe.csv",
            "registro_subclasse": f"{BASE_CAD}/registro_subclasse.csv",
        }

        dfs: dict = {}
        for nome, url in urls.items():
            try:
                dfs[nome] = baixar_csv(url)
            except requests.exceptions.Timeout:
                self._aviso(f"Timeout ao baixar {url}. Etapa 1 abortada.")
                return set()
            except requests.exceptions.HTTPError as exc:
                self._aviso(f"Erro HTTP ({exc.response.status_code}) ao baixar {url}. Etapa 1 abortada.")
                return set()
            except Exception as exc:  # noqa: BLE001
                self._aviso(f"Erro inesperado ao baixar {nome}: {exc}. Etapa 1 abortada.")
                return set()

        # Merge dos 3 datasets pelo campo CNPJ_FUNDO
        try:
            df = dfs["registro_fundo"]
            for extra_key in ("registro_classe", "registro_subclasse"):
                extra = dfs[extra_key]
                # Mantém apenas colunas que ainda não existem no df principal
                cols_novas = ["CNPJ_FUNDO"] + [c for c in extra.columns if c not in df.columns]
                df = df.merge(extra[cols_novas], on="CNPJ_FUNDO", how="left")
        except Exception as exc:  # noqa: BLE001
            self._aviso(f"Erro ao fazer merge dos CSVs de cadastro: {exc}. Etapa 1 abortada.")
            return set()

        # Verifica colunas obrigatórias
        colunas_obrigatorias = {"CNPJ_FUNDO", "DENOM_SOCIAL", "TP_FUNDO", "SIT"}
        ausentes = colunas_obrigatorias - set(df.columns)
        if ausentes:
            self._aviso(
                f"Colunas ausentes no cadastro: {ausentes}.\n"
                f"Colunas disponíveis: {list(df.columns)}\n"
                "Etapa 1 abortada."
            )
            return set()

        # Filtros
        df = df[df["SIT"] == SITUACAO_ATIVA]
        df = df[df["TP_FUNDO"].isin(TIPOS_FUNDO)]
        df = df.drop_duplicates(subset=["CNPJ_FUNDO"])

        importados = 0
        cnpjs: set[str] = set()

        for _, row in df.iterrows():
            cnpj = str(row["CNPJ_FUNDO"]).strip()
            if not cnpj:
                continue

            defaults = {
                "nome": str(row.get("DENOM_SOCIAL", "")).strip(),
                "classe": str(row.get("TP_FUNDO", "")).strip(),
                "subclasse": str(row.get("CLASSE_ANBIMA", "")).strip() if "CLASSE_ANBIMA" in row else "",
                "administrador": str(row.get("NM_ADMIN", "")).strip() if "NM_ADMIN" in row else "",
                "gestor": str(row.get("NM_GESTOR", "")).strip() if "NM_GESTOR" in row else "",
                "situacao": str(row.get("SIT", SITUACAO_ATIVA)).strip(),
                "tipo_anbima": str(row.get("CLASSE_ANBIMA", "")).strip() if "CLASSE_ANBIMA" in row else "",
            }

            if force:
                obj, _ = Fundo.objects.update_or_create(cnpj=cnpj, defaults=defaults)
            else:
                obj, created = Fundo.objects.get_or_create(cnpj=cnpj, defaults=defaults)
                if not created:
                    # Atualiza apenas campos vazios
                    for campo, valor in defaults.items():
                        if not getattr(obj, campo) and valor:
                            setattr(obj, campo, valor)
                    obj.save()

            cnpjs.add(cnpj)
            importados += 1

        self.stdout.write(
            self.style.SUCCESS(f"  [1/3] ✓ Cadastro: {importados} fundos importados")
        )
        return cnpjs

    # ------------------------------------------------------------------
    # Etapa 2 — Informe diário
    # ------------------------------------------------------------------
    def _importar_informe_diario(
        self, n_meses: int, cnpjs_validos: set[str], force: bool
    ) -> None:
        if not cnpjs_validos:
            self._aviso("[2/3] Nenhum CNPJ disponível. Etapa 2 pulada.")
            return

        meses = ultimos_n_meses(n_meses)
        fundo_map: dict[str, Fundo] = {
            f.cnpj: f for f in Fundo.objects.filter(cnpj__in=cnpjs_validos)
        }

        total_importados = 0

        for mes in meses:
            url = f"{BASE_INF}/inf_diario_fi_{mes}.zip"
            nome_csv = f"inf_diario_fi_{mes}.csv"
            self.stdout.write(f"    ↳ Baixando informe {mes}...")

            try:
                df = baixar_zip_csv(url, nome_csv)
            except requests.exceptions.HTTPError as exc:
                if exc.response.status_code == 404:
                    self._aviso(f"    404 – informe {mes} não encontrado, tentando mês anterior...")
                    # Tenta o mês imediatamente anterior a este
                    mes_anterior = ultimos_n_meses(n_meses + 1)[-1]
                    url2 = f"{BASE_INF}/inf_diario_fi_{mes_anterior}.zip"
                    nome_csv2 = f"inf_diario_fi_{mes_anterior}.csv"
                    try:
                        df = baixar_zip_csv(url2, nome_csv2)
                        mes = mes_anterior
                    except Exception as exc2:  # noqa: BLE001
                        self._aviso(f"    Mês anterior também falhou: {exc2}. Pulando.")
                        continue
                else:
                    self._aviso(f"    Erro HTTP {exc.response.status_code} para {mes}. Pulando.")
                    continue
            except requests.exceptions.Timeout:
                self._aviso(f"    Timeout ao baixar informe {mes}. Pulando.")
                continue
            except Exception as exc:  # noqa: BLE001
                self._aviso(f"    Erro inesperado para {mes}: {exc}. Pulando.")
                continue

            # Valida colunas
            colunas_obrigatorias = {"CNPJ_FUNDO", "DT_COMPTC", "VL_QUOTA", "VL_PATRIM_LIQ"}
            ausentes = colunas_obrigatorias - set(df.columns)
            if ausentes:
                self._aviso(
                    f"    Colunas ausentes em {mes}: {ausentes}. "
                    f"Disponíveis: {list(df.columns)}. Pulando."
                )
                continue

            # Filtra apenas fundos do banco
            df = df[df["CNPJ_FUNDO"].isin(cnpjs_validos)].copy()
            df["DT_COMPTC"] = df["DT_COMPTC"].astype(str)

            # Se não for --force, filtra os já importados por data
            if not force:
                datas_existentes: set[str] = set(
                    FundoInformeDiario.objects.filter(
                        fundo__cnpj__in=df["CNPJ_FUNDO"].unique()
                    ).values_list("data", flat=True)
                )
                # Converte para string iso para comparação
                datas_existentes_str = {str(d) for d in datas_existentes}
                df = df[~df["DT_COMPTC"].isin(datas_existentes_str)]

            # Salva em lotes
            objs = []
            for _, row in df.iterrows():
                cnpj = str(row["CNPJ_FUNDO"]).strip()
                fundo = fundo_map.get(cnpj)
                if fundo is None:
                    continue

                nr_cotistas = None
                if "NR_COTST" in row and not _is_nan(row["NR_COTST"]):
                    try:
                        nr_cotistas = int(float(row["NR_COTST"]))
                    except (ValueError, TypeError):
                        pass

                try:
                    objs.append(
                        FundoInformeDiario(
                            fundo=fundo,
                            data=row["DT_COMPTC"],
                            valor_cota=float(row["VL_QUOTA"]),
                            patrimonio_liquido=float(row["VL_PATRIM_LIQ"]),
                            nr_cotistas=nr_cotistas,
                        )
                    )
                except (ValueError, TypeError):
                    continue

                if len(objs) >= LOTE:
                    FundoInformeDiario.objects.bulk_create(objs, ignore_conflicts=True)
                    total_importados += len(objs)
                    objs = []

            if objs:
                FundoInformeDiario.objects.bulk_create(objs, ignore_conflicts=True)
                total_importados += len(objs)

        self.stdout.write(
            self.style.SUCCESS(
                f"  [2/3] ✓ Informe diário: {total_importados} registros importados ({n_meses} meses)"
            )
        )

    # ------------------------------------------------------------------
    # Etapa 3 — Carteira
    # ------------------------------------------------------------------
    def _importar_carteira(self, cnpjs_validos: set[str], force: bool) -> None:
        if not cnpjs_validos:
            self._aviso("[3/3] Nenhum CNPJ disponível. Etapa 3 pulada.")
            return

        mes = ultimos_n_meses(1)[0]
        url = f"{BASE_CDA}/cda_fi_{mes}.zip"
        nome_csv = f"cda_fi_{mes}.csv"
        self.stdout.write(f"    ↳ Baixando carteira {mes}...")

        try:
            df = baixar_zip_csv(url, nome_csv)
        except requests.exceptions.HTTPError as exc:
            if exc.response.status_code == 404:
                self._aviso(f"    404 – carteira {mes} não encontrada, tentando mês anterior...")
                mes = ultimos_n_meses(2)[1]
                url = f"{BASE_CDA}/cda_fi_{mes}.zip"
                nome_csv = f"cda_fi_{mes}.csv"
                try:
                    df = baixar_zip_csv(url, nome_csv)
                except Exception as exc2:  # noqa: BLE001
                    self._aviso(f"    Mês anterior também falhou: {exc2}. Etapa 3 abortada.")
                    return
            else:
                self._aviso(f"    Erro HTTP {exc.response.status_code}. Etapa 3 abortada.")
                return
        except requests.exceptions.Timeout:
            self._aviso("    Timeout ao baixar carteira. Etapa 3 abortada.")
            return
        except Exception as exc:  # noqa: BLE001
            self._aviso(f"    Erro inesperado: {exc}. Etapa 3 abortada.")
            return

        # Detecta colunas disponíveis e valida
        colunas_obrigatorias = {"CNPJ_FUNDO"}
        ausentes = colunas_obrigatorias - set(df.columns)
        if ausentes:
            self._aviso(
                f"    Colunas ausentes na carteira: {ausentes}. "
                f"Disponíveis: {list(df.columns)}. Etapa 3 abortada."
            )
            return

        # Identifica coluna de categoria e valor de mercado (nomes variam por ano)
        col_categoria = _detect_col(df.columns, ["DS_ATIVO", "TP_APLIC", "CATEGORIA"])
        col_valor = _detect_col(df.columns, ["VL_MERC_POS_FINAL", "VL_MERCADO", "VL_MERC"])

        df = df[df["CNPJ_FUNDO"].isin(cnpjs_validos)].copy()
        competencia = f"{mes[:4]}-{mes[4:]}"  # ex: 2026-03

        # Mapa CNPJ → Fundo
        fundo_map: dict[str, Fundo] = {
            f.cnpj: f for f in Fundo.objects.filter(cnpj__in=df["CNPJ_FUNDO"].unique())
        }

        importados = 0
        for cnpj, grupo in df.groupby("CNPJ_FUNDO"):
            cnpj = str(cnpj).strip()
            fundo = fundo_map.get(cnpj)
            if fundo is None:
                continue

            # Monta JSON de itens agrupados por categoria
            itens: list[dict] = []
            valor_total = 0.0

            if col_valor:
                grupo[col_valor] = grupo[col_valor].apply(
                    lambda x: float(x) if not _is_nan(x) else 0.0
                )
                valor_total = grupo[col_valor].sum()

            if col_categoria and col_valor and valor_total > 0:
                por_cat = grupo.groupby(col_categoria)[col_valor].sum().reset_index()
                for _, cat_row in por_cat.iterrows():
                    vm = float(cat_row[col_valor])
                    itens.append(
                        {
                            "categoria": str(cat_row[col_categoria]),
                            "percentual": round(vm / valor_total * 100, 2),
                            "valor_mercado": round(vm, 2),
                        }
                    )
            elif col_categoria:
                # Sem valor, apenas lista as categorias
                for cat in grupo[col_categoria].dropna().unique():
                    itens.append({"categoria": str(cat), "percentual": 0.0, "valor_mercado": 0.0})

            if force:
                FundoCarteira.objects.update_or_create(
                    fundo=fundo,
                    competencia=competencia,
                    defaults={"itens": itens},
                )
            else:
                FundoCarteira.objects.get_or_create(
                    fundo=fundo,
                    competencia=competencia,
                    defaults={"itens": itens},
                )

            importados += 1

        self.stdout.write(
            self.style.SUCCESS(f"  [3/3] ✓ Carteira: {importados} fundos importados")
        )

    # ------------------------------------------------------------------
    # Helpers internos
    # ------------------------------------------------------------------
    def _aviso(self, msg: str) -> None:
        self.stdout.write(self.style.WARNING(f"  ⚠ {msg}"))


# ---------------------------------------------------------------------------
# Funções auxiliares de módulo
# ---------------------------------------------------------------------------

def _is_nan(value: Any) -> bool:
    """Retorna True se o valor é NaN (float nan)."""
    try:
        return math.isnan(float(value))
    except (TypeError, ValueError):
        return False


def _detect_col(columns: Any, candidates: list[str]) -> str | None:
    """Retorna o primeiro candidato presente nas colunas, ou None."""
    for c in candidates:
        if c in columns:
            return c
    return None
