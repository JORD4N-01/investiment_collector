"""
importar_cvm.py
Management command que baixa dados abertos da CVM e popula o banco.

Uso:
    python manage.py importar_cvm               # ultimos 3 meses
    python manage.py importar_cvm --meses 6    # ultimos 6 meses
    python manage.py importar_cvm --force       # reimporta mesmo que ja existir
"""
from __future__ import annotations

import math
import io
import zipfile
import calendar
from datetime import date
from typing import Any

import requests
import pandas as pd
from django.core.management.base import BaseCommand

from fundos.models import Fundo, FundoCarteira, FundoInformeDiario
from fundos.services_cvm import baixar_csv, ultimos_n_meses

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
    help = "Baixa dados da CVM e popula o banco: cadastro, informe diario e carteira."

    def add_arguments(self, parser: Any) -> None:
        parser.add_argument(
            "--meses",
            type=int,
            default=3,
            help="Numero de meses de informe diario a importar (padrao: 3).",
        )
        parser.add_argument(
            "--force",
            action="store_true",
            default=False,
            help="Reimporta registros mesmo que ja existam no banco.",
        )

    def handle(self, *args: Any, **options: Any) -> None:
        n_meses: int = options["meses"]
        force: bool = options["force"]

        self.stdout.write(self.style.MIGRATE_HEADING("\n=== Importacao CVM ===\n"))

        # Etapa 1 – Cadastro
        cnpjs_importados = self._importar_cadastro(force)

        # Etapa 2 – Informe diario
        self._importar_informe_diario(n_meses, cnpjs_importados, force)

        # Etapa 3 – Carteira
        self._importar_carteira(cnpjs_importados, force)

        self.stdout.write(self.style.SUCCESS("\n[OK] Importacao concluida.\n"))

    def _importar_cadastro(self, force: bool) -> set[str]:
        self.stdout.write("  Baixando cadastro de fundos...")
        
        url = f"{BASE_CAD}/cad_fi.csv"
        try:
            df = baixar_csv(url)
        except Exception as exc:
            self._aviso(f"Erro ao baixar cadastro em {url}: {exc}. Etapa 1 abortada.")
            return set()

        cnpj_col = _detect_col(df.columns, ["CNPJ_FUNDO", "CNPJ_FUNDO_CLASSE"])
        nome_col = _detect_col(df.columns, ["DENOM_SOCIAL", "NOME"])
        tipo_col = _detect_col(df.columns, ["TP_FUNDO", "CLASSE"])
        sit_col = _detect_col(df.columns, ["SIT", "SITUACAO"])

        if not all([cnpj_col, nome_col, tipo_col, sit_col]):
            self._aviso(f"Colunas obrigatorias ausentes no cadastro. Colunas: {list(df.columns)}")
            return set()

        # Filtros
        df = df[df[sit_col] == SITUACAO_ATIVA]
        tipos = df[tipo_col].astype(str).str.strip()
        df = df[tipos.isin(TIPOS_FUNDO)]
        df = df.drop_duplicates(subset=[cnpj_col])

        importados = 0
        cnpjs: set[str] = set()

        for _, row in df.iterrows():
            cnpj = str(row[cnpj_col]).strip()
            if not cnpj:
                continue

            defaults = {
                "nome": str(row.get(nome_col, "")).strip(),
                "classe": str(row.get(tipo_col, "")).strip(),
                "subclasse": str(row.get("CLASSE_ANBIMA", "")).strip(),
                "administrador": str(row.get("ADMIN", row.get("NM_ADMIN", ""))).strip(),
                "gestor": str(row.get("GESTOR", row.get("NM_GESTOR", ""))).strip(),
                "situacao": str(row.get(sit_col, SITUACAO_ATIVA)).strip(),
                "tipo_anbima": str(row.get("CLASSE_ANBIMA", "")).strip(),
            }

            if force:
                Fundo.objects.update_or_create(cnpj=cnpj, defaults=defaults)
            else:
                obj, created = Fundo.objects.get_or_create(cnpj=cnpj, defaults=defaults)
                if not created:
                    for campo, valor in defaults.items():
                        if not getattr(obj, campo) and valor:
                            setattr(obj, campo, valor)
                    obj.save()

            cnpjs.add(cnpj)
            importados += 1

        self.stdout.write(self.style.SUCCESS(f"  [1/3] OK Cadastro: {importados} fundos importados"))
        return cnpjs

    def _importar_informe_diario(self, n_meses: int, cnpjs_validos: set[str], force: bool) -> None:
        if not cnpjs_validos:
            self._aviso("[2/3] Nenhum CNPJ disponivel. Etapa 2 pulada.")
            return

        meses = ultimos_n_meses(n_meses)
        fundo_map: dict[str, Fundo] = {f.cnpj: f for f in Fundo.objects.filter(cnpj__in=cnpjs_validos)}
        total_importados = 0

        for mes in meses:
            url = f"{BASE_INF}/inf_diario_fi_{mes}.zip"
            nome_csv = f"inf_diario_fi_{mes}.csv"
            self.stdout.write(f"    -> Baixando informe {mes}...")

            try:
                df = self._baixar_zip_csv_smart(url, nome_csv)
            except Exception as exc:
                self._aviso(f"    Erro ao obter {mes}: {exc}. Pulando.")
                continue

            cnpj_col = _detect_col(df.columns, ["CNPJ_FUNDO", "CNPJ_FUNDO_CLASSE"])
            if not cnpj_col:
                self._aviso(f"    Coluna de CNPJ nao encontrada em {mes}. Pulando.")
                continue

            df = df[df[cnpj_col].isin(cnpjs_validos)].copy()
            if df.empty:
                continue

            if force:
                # Reimportacao: remove previamente o periodo para evitar violacao de unicidade.
                ano = int(mes[:4])
                mes_num = int(mes[4:])
                start = date(ano, mes_num, 1)
                end = date(ano, mes_num, calendar.monthrange(ano, mes_num)[1])
                fundos_mes = [fundo_map.get(str(c).strip()) for c in df[cnpj_col].unique()]
                fundos_mes = [f for f in fundos_mes if f is not None]
                if fundos_mes:
                    FundoInformeDiario.objects.filter(fundo__in=fundos_mes, data__range=(start, end)).delete()

            objs = []
            for _, row in df.iterrows():
                fundo = fundo_map.get(str(row[cnpj_col]).strip())
                if not fundo:
                    continue
                
                try:
                    objs.append(FundoInformeDiario(
                        fundo=fundo,
                        data=row["DT_COMPTC"],
                        valor_cota=float(row["VL_QUOTA"]),
                        patrimonio_liquido=float(row["VL_PATRIM_LIQ"]),
                        nr_cotistas=int(float(row["NR_COTST"])) if not _is_nan(row["NR_COTST"]) else None,
                    ))
                except:
                    continue

                if len(objs) >= LOTE:
                    FundoInformeDiario.objects.bulk_create(objs, ignore_conflicts=not force)
                    total_importados += len(objs)
                    objs = []

            if objs:
                FundoInformeDiario.objects.bulk_create(objs, ignore_conflicts=not force)
                total_importados += len(objs)

        self.stdout.write(self.style.SUCCESS(f"  [2/3] OK Informe diario: {total_importados} registros importados"))

    def _importar_carteira(self, cnpjs_validos: set[str], force: bool) -> None:
        if not cnpjs_validos:
            return

        meses_tentar = ultimos_n_meses(3)
        df = None
        mes_escolhido = None

        for mes in meses_tentar:
            url = f"{BASE_CDA}/cda_fi_{mes}.zip"
            nome_csv = f"cda_fi_{mes}.csv"
            self.stdout.write(f"    -> Tentando carteira {mes}...")
            try:
                df = self._baixar_zip_csv_smart(url, nome_csv)
                mes_escolhido = mes
                break
            except Exception:
                continue

        if df is None:
            self._aviso("Nao foi possivel obter dados de carteira nos ultimos 3 meses.")
            return

        cnpj_col = _detect_col(df.columns, ["CNPJ_FUNDO_CLASSE", "CNPJ_FUNDO"])
        if not cnpj_col:
            self._aviso("Coluna de CNPJ nao encontrada na carteira.")
            return

        df = df[df[cnpj_col].isin(cnpjs_validos)].copy()
        competencia = f"{mes_escolhido[:4]}-{mes_escolhido[4:]}"
        fundo_map = {f.cnpj: f for f in Fundo.objects.filter(cnpj__in=df[cnpj_col].unique())}

        importados = 0
        col_cat = _detect_col(df.columns, ["TP_APLIC", "CATEGORIA", "DS_ATIVO"])
        col_val = _detect_col(df.columns, ["VL_MERC_POS_FINAL", "VL_MERCADO", "VL_VALOR"])

        for cnpj, grupo in df.groupby(cnpj_col):
            fundo = fundo_map.get(str(cnpj).strip())
            if not fundo:
                continue

            itens = []
            if col_cat and col_val:
                v_total = grupo[col_val].sum()
                if v_total > 0:
                    for cat, v in grupo.groupby(col_cat)[col_val].sum().items():
                        itens.append({
                            "categoria": str(cat),
                            "percentual": round((v / v_total) * 100, 2),
                            "valor_mercado": round(float(v), 2)
                        })

            FundoCarteira.objects.update_or_create(
                fundo=fundo, competencia=competencia, defaults={"itens": itens}
            )
            importados += 1

        self.stdout.write(self.style.SUCCESS(f"  [3/3] OK Carteira: {importados} fundos importados"))

    def _baixar_zip_csv_smart(self, url: str, nome_esperado: str) -> pd.DataFrame:
        response = requests.get(url, timeout=120)
        response.raise_for_status()
        with zipfile.ZipFile(io.BytesIO(response.content)) as z:
            arquivos = z.namelist()
            if nome_esperado in arquivos:
                nome_final = nome_esperado
            else:
                # Tenta encontrar o arquivo mais provavel
                provaveis = [
                    f
                    for f in arquivos
                    if f.startswith("cda_fi_")
                    or f.startswith("cda_fie_")
                    or f.startswith("inf_diario_")
                ]
                if provaveis:
                    nome_final = provaveis[0]
                else:
                    nome_final = arquivos[0]
            
            with z.open(nome_final) as f:
                return pd.read_csv(f, sep=";", encoding="latin-1", low_memory=False)

    def _aviso(self, msg: str) -> None:
        self.stdout.write(self.style.WARNING(f"  [!] {msg}"))


def _is_nan(value: Any) -> bool:
    try:
        return math.isnan(float(value))
    except:
        return False


def _detect_col(columns: Any, candidates: list[str]) -> str | None:
    for c in candidates:
        if c in columns:
            return c
    return None
