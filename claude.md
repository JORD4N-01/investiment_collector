# claude.md

Este arquivo é um **diário/guia vivo do projeto** para facilitar continuidade de trabalho (por humanos e por IA).

## Objetivo do projeto (MVP)
Sistema educacional para:
- calcular perfil de investidor via questionário
- exibir dashboard (cards/gráficos placeholder)
- simular investimentos (educativo)
- oferecer chat “assistente” **simulado (mock)**

Importante: **não é recomendação financeira**.

## Decisões registradas
- **2026-04-15**: Integração com LLM (Anthropic/Claude) **adiada**. O assistente deve funcionar com **mock data / respostas mock** por enquanto.

## Apps (Django)
- `core`: páginas gerais/landing
- `users`: autenticação (placeholder)
- `questionnaire`: questionário e cálculo de perfil
- `dashboard`: painel principal (inclui sidebar do chat)
- `chat`: UI do chat (simulado)
- `simulation`: simulador (educativo; valores fictícios no MVP)

## Convenções de arquitetura
Padrão: **views finas** + camadas:
- `forms.py`: validação/normalização de entrada
- `services.py`: regras e cálculos
- `selectors.py`: leitura/montagem de dados (queries/contexto)

## Assistente (mock)
Escopo atual:
- Sem chamadas a APIs externas de IA.
- Respostas com:
  - FAQ simples (ex.: “o que é CDI?”)
  - regras/heurísticas leves
  - texto educativo e genérico
  - sem recomendações financeiras

Sugestão de contrato (quando existir endpoint):
- `POST /api/assistente/`
  - Request: `{ "mensagem": "...", "historico": [...] }`
  - Response: `{ "resposta": "..." }`

Persistência (quando implementado): salvar histórico em `HistoricoChat`.

## Dados CVM
No MVP:
- telas e fluxos podem usar **dados mockados (CVM-like)**
- ingestão/sincronização real fica para etapa posterior

## Ambiente e comandos
Windows (PowerShell):
- ativar venv: `\.venv\Scripts\Activate.ps1`
- instalar deps: `pip install -r requirements.txt`
- migrar: `python manage.py migrate`
- rodar: `python manage.py runserver 127.0.0.1:8000`

## Variáveis de ambiente
Atual:
- `SECRET_KEY` (produção)
- `DEBUG`
- `DATABASE_URL` (produção)
- `ALLOWED_HOSTS`

Futuro (quando autenticação social entrar):
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`

## Checklists rápidos antes de abrir PR
- views finas; lógica vai para `services.py`
- retornos JSON padronizados quando for endpoint
- não adicionar dependências externas sem necessidade
- manter o assistente como **mock** até decisão contrária

## Próximas atualizações deste arquivo
Sempre que houver:
- mudança de escopo/decisão (ex.: ativar LLM)
- novos endpoints/contratos
- novos comandos de setup
- mudanças grandes na arquitetura
