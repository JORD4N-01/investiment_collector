# Integração CVM — Documentação

Data: 2026-04-23  
Responsável: Backend

Este arquivo documenta tudo relacionado à integração com os dados públicos da CVM (Comissão de Valores Mobiliários) no projeto Investiq.

---

## O que é a API da CVM

A CVM não oferece uma API REST tradicional. Os dados são disponibilizados como **arquivos CSV hospedados em um servidor público**, atualizados diariamente/mensalmente. O acesso é gratuito e aberto — sem autenticação ou chave de API.

Portal oficial: https://dados.cvm.gov.br

---

## Como funciona no projeto

O usuário nunca acessa a CVM diretamente. O fluxo é:

```
CVM (arquivos CSV públicos)
        ↓
python manage.py importar_cvm
(baixa, descompacta, filtra e processa)
        ↓
Banco de dados PostgreSQL
(tabelas: fundos_fundo, fundos_fundoinformediario, fundos_fundocarteira)
        ↓
API interna Django
(endpoints: /api/fundos/, /api/fundos/{cnpj}/historico/, etc.)
        ↓
Frontend (dashboard, simulador, assistente IA)
```

---

## Datasets utilizados

### 1. Cadastro de Fundos
**Dataset:** Fundos de Investimento — Informação Cadastral (Classes e Subclasses de Cotas)  
**Formato:** CSV direto (sem ZIP)  
**Atualização:** Diária (terça a sábado, 08h)

| Arquivo | URL | Descrição |
|---|---|---|
| `registro_fundo.csv` | `https://dados.cvm.gov.br/dados/FI/CAD/DADOS/registro_fundo.csv` | Dados gerais do fundo |
| `registro_classe.csv` | `https://dados.cvm.gov.br/dados/FI/CAD/DADOS/registro_classe.csv` | Classe do fundo |
| `registro_subclasse.csv` | `https://dados.cvm.gov.br/dados/FI/CAD/DADOS/registro_subclasse.csv` | Subclasse do fundo |

**Colunas utilizadas:**
- `CNPJ_FUNDO` → chave de cruzamento entre os 3 arquivos
- `DENOM_SOCIAL` → nome do fundo
- `TP_FUNDO` → tipo (FI, FIA, FIM)
- `SIT` → situação (filtro: EM FUNCIONAMENTO NORMAL)
- `CLASSE_ANBIMA` → classificação ANBIMA
- `NM_ADMIN` → nome do administrador
- `NM_GESTOR` → nome do gestor

**Filtros aplicados na ingestão:**
- `SIT == 'EM FUNCIONAMENTO NORMAL'`
- `TP_FUNDO` em `['FI', 'FIA', 'FIM']`

---

### 2. Informe Diário
**Dataset:** Fundos de Investimento — Informe Diário  
**Formato:** ZIP contendo CSV  
**Atualização:** Diária (segunda a sábado, 08h)  
**Histórico disponível:** Últimos 12 meses

**URL padrão:**
```
https://dados.cvm.gov.br/dados/FI/DOC/INF_DIARIO/DADOS/inf_diario_fi_AAAAMM.zip
```

**Exemplos:**
```
inf_diario_fi_202602.zip → Fevereiro/2026
inf_diario_fi_202603.zip → Março/2026
inf_diario_fi_202604.zip → Abril/2026
```

**Colunas utilizadas:**
- `CNPJ_FUNDO` → chave de cruzamento com cadastro
- `DT_COMPTC` → data de competência
- `VL_QUOTA` → valor da cota
- `VL_PATRIM_LIQ` → patrimônio líquido
- `NR_COTST` → número de cotistas

**Uso no projeto:**
- Gráfico de evolução de cota no dashboard
- Taxa real para cálculo no simulador
- Contexto para o assistente IA explicar rentabilidade

---

### 3. Composição de Carteira (CDA)
**Dataset:** Fundos de Investimento — Composição e Diversificação das Aplicações  
**Formato:** ZIP contendo CSV  
**Atualização:** Diária para meses recentes, semanal para meses anteriores  
**Histórico disponível:** Últimos 12 meses

**URL padrão:**
```
https://dados.cvm.gov.br/dados/FI/DOC/CDA/DADOS/cda_fi_AAAAMM.zip
```

**Exemplo:**
```
cda_fi_202603.zip → Março/2026
```

**Colunas utilizadas:**
- `CNPJ_FUNDO` → chave de cruzamento com cadastro
- `TP_APLIC` → tipo de aplicação (categoria do ativo)
- `PC_COMPOSICAO_CARTEIRA` → percentual na carteira
- `VL_MERC_POS_FINAL` → valor de mercado da posição

**Uso no projeto:**
- Gráfico de composição de carteira no dashboard
- Contexto para o assistente IA explicar "o que esse fundo tem dentro"

---

## Tabelas do banco populadas pela ingestão

### `fundos_fundo`
Cadastro dos fundos filtrados e processados.

| Campo | Origem CVM |
|---|---|
| `cnpj` | `CNPJ_FUNDO` |
| `nome` | `DENOM_SOCIAL` |
| `classe` | `TP_FUNDO` |
| `subclasse` | `CLASSE_ANBIMA` |
| `administrador` | `NM_ADMIN` |
| `gestor` | `NM_GESTOR` |
| `situacao` | `SIT` |
| `tipo_anbima` | `CLASSE_ANBIMA` |
| `atualizado_em` | gerado automaticamente |

### `fundos_fundoinformediario`
Histórico diário de cotas por fundo.

| Campo | Origem CVM |
|---|---|
| `fundo` | FK → `fundos_fundo` via `CNPJ_FUNDO` |
| `data` | `DT_COMPTC` |
| `valor_cota` | `VL_QUOTA` |
| `patrimonio_liquido` | `VL_PATRIM_LIQ` |
| `nr_cotistas` | `NR_COTST` |

### `fundos_fundocarteira`
Composição mensal da carteira por fundo.

| Campo | Origem CVM |
|---|---|
| `fundo` | FK → `fundos_fundo` via `CNPJ_FUNDO` |
| `competencia` | extraído do nome do arquivo (`AAAAMM`) |
| `itens` | JSONField com lista de ativos agrupados |

**Estrutura do campo `itens`:**
```json
[
  {"categoria": "Títulos Públicos", "percentual": 55.12, "valor_mercado": 1234567.89},
  {"categoria": "Crédito Privado", "percentual": 30.55, "valor_mercado": 987654.32},
  {"categoria": "Caixa", "percentual": 14.33, "valor_mercado": 456789.10}
]
```

---

## Comando de ingestão

### Como rodar

Qualquer pessoa que clonar o repositório pode popular o banco com dados reais rodando:

```bash
python manage.py importar_cvm
```

O comando baixa tudo automaticamente da internet — não é necessário nenhum arquivo local.

### Argumentos disponíveis

```bash
# Padrão: baixa cadastro + últimos 3 meses de diário + carteira do mês mais recente
python manage.py importar_cvm

# Especificar quantos meses de informe diário baixar
python manage.py importar_cvm --meses 6

# Forçar reimportação mesmo se dados já existirem no banco
python manage.py importar_cvm --force
```

### Saída esperada no terminal

```
Iniciando importação CVM...

[1/3] Baixando cadastro de fundos...
      ✓ Cadastro: 8.432 fundos importados, 124 atualizados

[2/3] Baixando informe diário (3 meses)...
      → Fevereiro/2026: 245.123 registros
      → Março/2026: 251.847 registros
      → Abril/2026: 198.432 registros
      ✓ Informe diário: 695.402 registros importados

[3/3] Baixando composição de carteira (Março/2026)...
      ✓ Carteira: 6.218 fundos importados

✓ Importação concluída.
```

### Localização do arquivo

```
fundos/
  management/
    commands/
      importar_cvm.py
  services_cvm.py   ← funções de download e processamento
```

---

## Endpoints da API alimentados pela CVM

Após rodar `importar_cvm`, esses endpoints passam a retornar dados reais:

| Endpoint | Descrição |
|---|---|
| `GET /api/fundos/` | Lista fundos com filtros por classe/subclasse |
| `GET /api/fundos/{cnpj}/` | Detalhe de um fundo |
| `GET /api/fundos/{cnpj}/historico/` | Série temporal de cotas |
| `GET /api/fundos/{cnpj}/carteira/` | Composição da carteira |

Documentação completa: `http://127.0.0.1:8000/api/docs/`

---

## Mapeamento de perfil de investidor → fundos

| Perfil | Tipos de fundo recomendados |
|---|---|
| Conservador | `FI` — Renda Fixa (CLASSE_ANBIMA: RF Simples, Referenciado DI) |
| Moderado | `FIM` — Multimercado (CLASSE_ANBIMA: MM Macro, Balanceado) |
| Arrojado | `FIA` — Ações (CLASSE_ANBIMA: Ações Livre, Small Caps) |

---

## Decisões técnicas

| Decisão | Motivo |
|---|---|
| Download automático via `requests` | Qualquer pessoa que clonar o repositório consegue popular o banco sem arquivos locais |
| Descompactação em memória (`io.BytesIO`) | Evita salvar arquivos temporários no disco |
| Filtro por `SIT` e `TP_FUNDO` antes de salvar | Reduz volume de ~500k para ~8k fundos relevantes |
| `update_or_create` no cadastro | Idempotente — rodar duas vezes não duplica dados |
| `bulk_create` em lotes de 500 no diário | Performance — evita timeout em grandes volumes |
| JSONField para itens da carteira | Flexível — estrutura da carteira varia por fundo |
| Arquivos CSV nunca entram no repositório | Arquivos são grandes (50-80MB cada) e mudam diariamente |

---

## Limitações e avisos

- Os dados da CVM têm atraso de **1 dia útil** (administradores têm prazo de 1 dia para envio)
- O sistema **não garante rentabilidade** — dados são usados apenas para fins educativos
- Em caso de indisponibilidade do servidor da CVM, o comando trata o erro e mantém os dados existentes no banco
- Dados históricos além de 12 meses não estão disponíveis nos arquivos padrão da CVM

---