# Contrato (API) — Alinhamento Backend ↔ Frontend

Documento interno para alinhar o formato dos endpoints JSON entre backend e frontend.

- Este contrato deve ser atualizado **sempre que um endpoint mudar**.
- Objetivo: permitir desenvolvimento paralelo (inclusive com mocks no frontend).

## Status (importante)

- O MVP atual está centrado em **views server-rendered** (Django templates) e **mocks/fixtures**.
- Os endpoints abaixo são o **contrato alvo** para uma fase futura (integração via API). Eles podem não existir ainda no código.
- Enquanto a API não é implementada, o dashboard/simulador usam dados mockados no frontend (ex.: `static/js/mock-data.js`) e fixtures carregadas no banco via `seed_mock_data`.

## Convenções

### Base URL

- Base: `/api/`

### Autenticação

- No MVP inicial, alguns endpoints podem rodar sem autenticação enquanto o fluxo de login não estiver pronto.
- Quando autenticação estiver ativa, a regra padrão é: endpoints retornam `401` quando não autenticado.

### Formato de datas

- Datas devem ser retornadas em ISO 8601:
  - `YYYY-MM-DD` para datas sem horário
  - `YYYY-MM-DDTHH:MM:SSZ` quando houver horário (UTC)

### Erros (padrão)

- `400 Bad Request`
  ```json
  {"error": {"code": "validation_error", "message": "Dados inválidos.", "fields": {"campo": ["mensagem"]}}}
  ```
- `401 Unauthorized`
  ```json
  {"error": {"code": "unauthorized", "message": "Autenticação necessária."}}
  ```
- `404 Not Found`
  ```json
  {"error": {"code": "not_found", "message": "Recurso não encontrado."}}
  ```

### Paginação (quando aplicável)

- Para listagens grandes:
  ```json
  {"count": 123, "results": [/* items */]}
  ```

---

## Endpoints

### POST /api/questionario/

Calcula o perfil a partir das respostas e salva (session/modelo, conforme evolução).

Request:
```json
{
  "respostas": [
    {"pergunta_id": 1, "opcao_id": 3},
    {"pergunta_id": 2, "opcao_id": 8}
  ]
}
```

Response:
```json
{
  "perfil": "moderado",
  "score": 45,
  "descricao": "Perfil moderado (texto educativo)."
}
```

---

### GET /api/perfil/

Retorna o perfil do usuário logado (ou da sessão no MVP).

Response:
```json
{
  "tipo": "moderado",
  "score": 45,
  "criado_em": "2026-04-15"
}
```

---

### GET /api/fundos/

Lista fundos com classificação (base CVM). Deve suportar filtros por classe/subclasse.

Query params (opcionais):
- `classe`: string
- `subclasse`: string
- `q`: busca textual (nome)

Response:
```json
{
  "count": 2,
  "results": [
    {
      "cnpj": "00.000.000/0001-00",
      "nome": "FUNDO EXEMPLO A",
      "classe": "Renda Fixa",
      "subclasse": "Referenciado DI"
    },
    {
      "cnpj": "11.111.111/0001-11",
      "nome": "FUNDO EXEMPLO B",
      "classe": "Ações",
      "subclasse": "Ações Livre"
    }
  ]
}
```

---

### GET /api/fundos/{cnpj}/

Detalhe do fundo.

Response:
```json
{
  "cnpj": "00.000.000/0001-00",
  "nome": "FUNDO EXEMPLO A",
  "classe": "Renda Fixa",
  "subclasse": "Referenciado DI",
  "administrador": "ADMIN EXEMPLO",
  "gestor": "GESTOR EXEMPLO"
}
```

---

### GET /api/fundos/{cnpj}/historico/

Série temporal baseada no INF_DIARIO_FI.

Query params (opcionais):
- `inicio`: `YYYY-MM-DD`
- `fim`: `YYYY-MM-DD`

Response:
```json
{
  "cnpj": "00.000.000/0001-00",
  "inicio": "2026-01-01",
  "fim": "2026-01-10",
  "series": [
    {"data": "2026-01-01", "valor_cota": 1.2345, "patrimonio_liquido": 1234567.89},
    {"data": "2026-01-02", "valor_cota": 1.2350, "patrimonio_liquido": 1239999.01}
  ]
}
```

---

### GET /api/fundos/{cnpj}/carteira/

Composição do fundo baseada no CARTEIRA_FI.

Query params (opcional):
- `competencia`: `YYYY-MM` (ex.: `2026-03`)

Response:
```json
{
  "cnpj": "00.000.000/0001-00",
  "competencia": "2026-03",
  "itens": [
    {"categoria": "Titulos Publicos", "percentual": 55.12},
    {"categoria": "Credito Privado", "percentual": 30.55},
    {"categoria": "Caixa", "percentual": 14.33}
  ]
}
```

---

### POST /api/simulador/

Simulação educativa (no início pode operar com séries mockadas; depois com histórico real).

Request:
```json
{
  "valor_inicial": 1000,
  "aporte_mensal": 200,
  "prazo_meses": 24,
  "cnpj_fundo": "00.000.000/0001-00"
}
```

Response:
```json
{
  "valor_final": 1587.23,
  "juros_acumulados": 387.23,
  "evolucao": [
    {"mes": 1, "valor": 1210.50},
    {"mes": 2, "valor": 1425.10}
  ]
}
```

---

### POST /api/assistente/

Assistente **mock** (sem LLM por enquanto). Responde com texto educativo.

Request:
```json
{
  "mensagem": "O que é CDI?",
  "historico": [
    {"role": "user", "content": "Olá"},
    {"role": "assistant", "content": "Oi!"}
  ],
  "contexto": {
    "perfil": "moderado",
    "fundo": {"cnpj": "00.000.000/0001-00", "classe": "Renda Fixa", "subclasse": "Referenciado DI"}
  }
}
```

Response:
```json
{
  "resposta": "CDI é uma taxa usada como referência... (texto educativo)"
}
```
