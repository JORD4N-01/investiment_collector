# Arquitetura / Organização (MVP)

Este projeto segue um padrão modular por **apps** (bounded contexts) + uma separação simples em camadas para manter **código limpo** e **responsabilidades claras**.

## Padrão aplicado

### 1) App-based modular architecture (Django)
Cada domínio do sistema fica em um app separado:

- `core`: páginas gerais (landing)
- `users`: autenticação mínima (login/cadastro) para rodar o MVP e usar usuários seedados
- `questionnaire`: questionário e cálculo/persistência do perfil
- `dashboard`: painel (cards/gráficos) + seleção de fundos mock + sidebar do chat
- `chat`: UI do assistente (Groq opcional via API; fallback quando não configurado)
- `simulation`: simulador educativo + histórico de simulações
- `api`: camada REST (roteamento central, handlers de exceção e documentação OpenAPI)

### 2) Views finas (Thin Views)
As `views.py` fazem apenas:

- ler request/validar com form
- orquestrar chamadas
- retornar `render()`

A lógica é empurrada para outras camadas.

### 3) Service Layer (Regras / lógica)
Arquivos `services.py` guardam regras de negócio e cálculos.

Exemplos:
- `questionnaire/services.py`: cálculo do perfil (mock)
- `simulation/services.py`: cálculo da simulação (mock)

Observação: neste MVP, parte das interações de UI (wizard do questionário, gráficos do dashboard e simulador) é feita em **JavaScript** no `static/js/`.

### 4) Selectors (Leitura / montagem de contexto)
Arquivos `selectors.py` centralizam “queries”/dados de leitura e composição de contexto.

Exemplos:
- `chat/selectors.py`: mensagens iniciais do chat
- `dashboard/selectors.py`: monta o contexto do dashboard

Esses selectors são usados para montar contexto de templates e evitar lógica de consulta espalhada em `views.py`.

### 5) Forms (Validação / normalização)
Arquivos `forms.py` encapsulam validação e normalização de inputs.

Exemplos:
- `questionnaire/forms.py`: valida escolhas do questionário
- `simulation/forms.py`: normaliza o valor (vírgula/ponto) e valida campos

### 6) API REST (DRF)
Implementação atual:

- autenticação por sessão (`SessionAuthentication`)
- permissão padrão autenticada (`IsAuthenticated`)
- renderer padrão JSON
- schema OpenAPI via drf-spectacular (`/api/schema/`)
- Swagger UI em `/api/docs/`
- roteamento central em `api/urls.py`

Endpoints já implementados:

- `POST /api/questionario/`
- `GET /api/perfil/`
- `POST /api/simulador/`
- `POST /api/assistente/`
- `GET /api/fundos/`
- `GET /api/fundos/{cnpj}/`
- `GET /api/fundos/{cnpj}/historico/`
- `GET /api/fundos/{cnpj}/carteira/`

Observação:
- O endpoint `/api/assistente/` usa Groq quando `GROQ_API_KEY` está configurada; caso contrário, retorna mensagem de indisponibilidade.

Padronização de erros:

- handler custom em `api/exceptions.py` no formato:
	- `{"error": {"code": "...", "message": "...", "fields": {...}}}` (quando aplicável)

## Por que isso ajuda

- Evita `views.py` gigantes e difíceis de manter
- Facilita testes (services/selectors/forms são testáveis sem template)
- Mantém o projeto pronto para evoluir (persistir perfil em modelo, autenticação real, gráficos etc.)

## Observação

As regras de perfil e a forma de simulação começam simplificadas, mas:
- o banco já tem modelos para questionário/simulações/chat
- fixtures/seed garantem um estado repetível para testes manuais
- o projeto pode evoluir para dados reais da CVM sem reescrever o fluxo

## Integração com Dados Abertos da CVM

O sistema vai usar os datasets da CVM como fonte primária de dados.

### Datasets

- **Fundos de Investimento + Classes/Subclasses de Cotas** (base do sistema)
- **INF_DIARIO_FI** (histórico diário: cota e patrimônio)
- **CARTEIRA_FI** (composição e percentuais)

### Abordagem sugerida (simples e evolutiva)

- **Camada de integração (adapters/clients)**: módulo dedicado para baixar/ler arquivos da CVM e normalizar campos.
- **Ingestão incremental**: comandos `manage.py` (ex.: `cvm_sync_*`) para importar/atualizar dados por período.
- **Persistência/caching**: armazenar o necessário no banco (e/ou cache) para evitar downloads repetidos e melhorar o tempo de resposta.
- **Selectors**: ler do banco/caches e montar o contexto do dashboard, simulação e explicações.
- **Services**: regras de negócio (ex.: métricas derivadas, agregações e validações de domínio).

### Princípios

- Tratar CVM como **fonte externa instável**: lidar com indisponibilidade, arquivos grandes e mudanças de layout.
- Preferir **idempotência** na ingestão: reprocessar períodos sem duplicar dados.
- Manter o MVP funcional mesmo que a ingestão falhe (graceful degradation).
