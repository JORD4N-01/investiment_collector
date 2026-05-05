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
- **2026-05-05**: Plano de integração de IA documentado em `docs/IA.md`, mas a execução segue **adiada**; o assistente continua mock.
- **2026-04-15**: Banco padrão definido como **PostgreSQL** (dev e produção) via `DATABASE_URL`.
- **2026-04-15**: Criado `contrato.md` para alinhar formatos JSON entre backend e frontend.
- **2026-04-15**: Documentação automática de API habilitada via **DRF + drf-spectacular** (Swagger/OpenAPI).
- **2026-04-17**: Fixtures (mock data) padronizadas e centralizadas em `database/mock/fixtures/` com seed unificado (`seed_mock_data`) e 3 usuários de teste (conservador/moderado/arrojado).
- **2026-04-17**: Driver PostgreSQL ajustado para `psycopg` (v3) e sanitização de `DATABASE_URL` (URL-encoding da senha) para evitar erros de encoding.
- **2026-04-18**: Implementado fluxo de telas do MVP (login/cadastro → questionário wizard → resultado → dashboard → simulador/histórico) com templates + JS.
- **2026-04-18**: Dashboard e simulador usam **Chart.js via CDN** e dados mockados (CVM-like) no frontend, além de contexto seedado no banco.
- **2026-04-18**: Para rodar localmente sem Postgres, suportado `DATABASE_URL=sqlite:///db.sqlite3` (via `.env`).
- **2026-04-18**: Corrigido erro 500 no dashboard causado por fallback de variável em include de template e ajustado `STATIC_URL` para servir estáticos no dev server.
- **2026-04-21**: Criado `database.md` com documentação completa do schema. Confirmadas 9 entidades principais do projeto: `HistoricoChat`, `Fundo`, `FundoInformeDiario`, `FundoCarteira`, `PerfilInvestidor`, `Pergunta`, `Opcao`, `RespostaQuestionario`, `SimulacaoInvestimento`. Verificado que SQLite local (`db.sqlite3`) contém todas as tabelas; PostgreSQL não pode ser validado a partir do repositório (sem dump/schema exportado em `database/postgres/`).
- **2026-04-21**: API REST implementada para os endpoints: `POST /api/questionario/`, `GET /api/perfil/`, `POST /api/simulador/`, `POST /api/assistente/`, com `services.py` por app e `serializers.py` dedicados.
- **2026-04-21**: Criado roteamento central em `api/urls.py` e padronização de erro em `api/exceptions.py` com formato de contrato (`validation_error`, `unauthorized`, `not_found`).
- **2026-04-21**: Regras de simulação atualizadas na API: taxa por perfil quando sem fundo (0.5%/0.8%/1.2% ao mês) e tentativa de taxa por histórico quando `cnpj_fundo` é informado.
- **2026-05-05**: Integracao LLM ativada via Groq (llama-3.3-70b-versatile) com RAG a partir do banco (perfil, fundo, carteira, simulacao).

## Apps (Django)
- `core`: páginas gerais/landing
- `users`: autenticação mínima (login/cadastro)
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

Plano futuro:
- O roteiro de integração (Groq + RAG) está descrito em `docs/IA.md`, mas **não** está ativo no MVP atual.

Contrato (definido):
- `POST /api/assistente/`
  - Request: `{ "mensagem": "...", "historico": [...], "contexto": {...} }`
  - Response: `{ "resposta": "..." }`

Persistência (implementado): salva histórico em `HistoricoChat` com dois registros por troca (`user` + `assistant`).

## Dados CVM
Datasets alvo (CVM):
- Base do sistema (obrigatório): **Fundos + Classes/Subclasses de Cotas**
- Histórico/rentabilidade (obrigatório): **INF_DIARIO_FI**
- Composição da carteira (importante): **CARTEIRA_FI**

No MVP inicial:
- telas e fluxos podem usar **dados mockados (CVM-like)**
- ingestão/sincronização real fica para etapa posterior

## Banco de dados
Documentação completa em: `database.md`

Schema atual (9 entidades):
- **chat**: `HistoricoChat` (histórico de mensagens usuario/assistente)
- **fundos**: `Fundo`, `FundoInformeDiario`, `FundoCarteira` (fundos, informes diários, carteira)
- **questionnaire**: `PerfilInvestidor`, `Pergunta`, `Opcao`, `RespostaQuestionario` (perfil, perguntas, respostas)
- **simulation**: `SimulacaoInvestimento` (simulações educativas)

Motor:
- **PostgreSQL** é o banco padrão via `DATABASE_URL` (defaut: `postgres://postgres:postgres@localhost:5432/investiment_collector`)
- **SQLite** é suportado para dev local via `.env` (`DATABASE_URL=sqlite:///db.sqlite3`)
- Workspace atual contém `db.sqlite3` com todas as tabelas confirmadas
- PostgreSQL não pode ser validado pelo repositório (sem artefato de dump/schema)

## Ambiente e comandos
Windows (PowerShell):
- ativar venv: `\.venv\Scripts\Activate.ps1`
- instalar deps: `pip install -r requirements.txt`
- migrar: `python manage.py migrate`
- seed (mock data): `python manage.py seed_mock_data --reset`
- rodar: `python manage.py runserver 127.0.0.1:8000`

Docs (Swagger/OpenAPI):
- Swagger UI: `http://127.0.0.1:8000/api/docs/`
- Schema OpenAPI: `http://127.0.0.1:8000/api/schema/`

Arquivos úteis:
- `.env.example` (template de variáveis)
- `.gitignore` (inclui `.env`, `*.sqlite3`, `__pycache__`, etc.)

## Variáveis de ambiente
Atual:
- `SECRET_KEY`
- `DEBUG`
- `DATABASE_URL` (PostgreSQL ou SQLite para dev)
- `ALLOWED_HOSTS`

Futuro (quando autenticação social entrar):
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`

## Checklists rápidos antes de abrir PR
- views finas; lógica vai para `services.py`
- retornos JSON padronizados quando for endpoint
- atualizar `contrato.md` quando mudar request/response
- não adicionar dependências externas sem necessidade
- manter o assistente como **mock** até decisão contrária

## Próximas atualizações deste arquivo
Sempre que houver:
- mudança de escopo/decisão (ex.: ativar LLM)
- novos endpoints/contratos
- novos comandos de setup
- mudanças grandes na arquitetura
