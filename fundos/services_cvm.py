"""
services_cvm.py
Funções utilitárias para download de dados abertos da CVM.
"""
from __future__ import annotations

import io
import zipfile
from datetime import date

import pandas as pd
import requests
from dateutil.relativedelta import relativedelta

BASE_URL = "https://dados.cvm.gov.br/dados/FI"


def baixar_csv(url: str, timeout: int = 60) -> pd.DataFrame:
    """Baixa um CSV direto (sem ZIP) e retorna DataFrame."""
    response = requests.get(url, timeout=timeout)
    response.raise_for_status()
    return pd.read_csv(
        io.BytesIO(response.content),
        sep=";",
        encoding="latin-1",
        low_memory=False,
    )


def baixar_zip_csv(url: str, nome_csv: str, timeout: int = 120) -> pd.DataFrame:
    """Baixa um ZIP, extrai o CSV interno e retorna DataFrame."""
    response = requests.get(url, timeout=timeout)
    response.raise_for_status()
    with zipfile.ZipFile(io.BytesIO(response.content)) as z:
        with z.open(nome_csv) as f:
            return pd.read_csv(f, sep=";", encoding="latin-1", low_memory=False)


def ultimos_n_meses(n: int) -> list[str]:
    """Retorna lista de strings AAAAMM dos últimos N meses (mais recente primeiro)."""
    hoje = date.today()
    meses: list[str] = []
    for i in range(1, n + 1):
        d = hoje - relativedelta(months=i)
        meses.append(d.strftime("%Y%m"))
    return meses  # ex: ['202603', '202602', '202601']
