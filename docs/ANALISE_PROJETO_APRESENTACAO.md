# Análise do Projeto para Apresentação

## 1) Visão geral do projeto

O **investiment_collector** é um sistema web educacional para:
- identificar perfil de investidor,
- exibir dashboard com dados de fundos,
- permitir simulações,
- oferecer um assistente conversacional.

O próprio repositório reforça que o projeto é **educacional** e **não é recomendação financeira**.

**Referências**
- `/home/runner/work/investiment_collector/investiment_collector/README.md:3-6`
- `/home/runner/work/investiment_collector/investiment_collector/README.md:91-99`

---

## 2) Principais componentes (arquitetura por apps)

O backend segue organização por apps Django (bounded contexts):
- `core`: páginas institucionais/landing.
- `users`: autenticação e cadastro.
- `questionnaire`: questionário e perfil do investidor.
- `dashboard`: painel principal.
- `chat`: assistente e histórico de mensagens.
- `simulation`: simulador e histórico de simulações.
- `fundos`: catálogo, histórico e carteira de fundos.
- `api`: roteamento REST e tratamento padronizado de erros.

**Referências**
- `/home/runner/work/investiment_collector/investiment_collector/config/settings.py:52-72`
- `/home/runner/work/investiment_collector/investiment_collector/README.md:43-52`
- `/home/runner/work/investiment_collector/investiment_collector/docs/ARCHITECTURE.md:7-17`

---

## 3) Padrão arquitetural e estrutura de código

O projeto adota:
- **views finas** (orquestração),
- **services** (regras/cálculos),
- **selectors** (consultas e composição de contexto),
- **forms/serializers** (validação/normalização).

Isso reduz acoplamento, facilita manutenção e prepara evolução incremental.

**Referências**
- `/home/runner/work/investiment_collector/investiment_collector/docs/ARCHITECTURE.md:18-47`
- `/home/runner/work/investiment_collector/investiment_collector/dashboard/views.py:7-14`
- `/home/runner/work/investiment_collector/investiment_collector/questionnaire/services.py:48-94`
- `/home/runner/work/investiment_collector/investiment_collector/fundos/selectors.py:4-35`

---

## 4) Tecnologias e bibliotecas utilizadas

### Backend (Python)
- Django 6
- Django REST Framework
- drf-spectacular (OpenAPI/Swagger)
- python-dotenv + dj-database-url
- psycopg (PostgreSQL)
- requests, pandas, python-dateutil (integração CVM)
- groq (LLM do assistente)

**Referências**
- `/home/runner/work/investiment_collector/investiment_collector/requirements.txt:1-14`
- `/home/runner/work/investiment_collector/investiment_collector/config/settings.py:201-227`

### Frontend/build
- Django Templates (SSR)
- JavaScript modular (ES Modules)
- Vite (bundle e hash em assets)
- Tailwind CSS (build via CLI)
- Chart.js e Lightweight Charts
- ESLint + Prettier

**Referências**
- `/home/runner/work/investiment_collector/investiment_collector/package.json:5-27`
- `/home/runner/work/investiment_collector/investiment_collector/vite.config.js:5-25`
- `/home/runner/work/investiment_collector/investiment_collector/tailwind.config.js:4-8`
- `/home/runner/work/investiment_collector/investiment_collector/.eslintrc.json:6-21`
- `/home/runner/work/investiment_collector/investiment_collector/core/templatetags/manifest.py:9-35`

---

## 5) Estrutura funcional (como o sistema se comporta)

### Fluxo principal (MVP)
1. Login/cadastro.
2. Questionário.
3. Resultado de perfil.
4. Dashboard.
5. Simulador e histórico.
6. Assistente contextual.

**Referências**
- `/home/runner/work/investiment_collector/investiment_collector/README.md:91-99`
- `/home/runner/work/investiment_collector/investiment_collector/questionnaire/views.py:23-156`
- `/home/runner/work/investiment_collector/investiment_collector/dashboard/views.py:7-14`
- `/home/runner/work/investiment_collector/investiment_collector/simulation/views.py:79-160`
- `/home/runner/work/investiment_collector/investiment_collector/chat/views.py:19-82`

### API REST
Endpoints implementados:
- `POST /api/questionario/`
- `GET /api/perfil/`
- `POST /api/simulador/`
- `POST /api/assistente/`
- `GET /api/fundos/*` (lista, detalhe, histórico, carteira)

**Referências**
- `/home/runner/work/investiment_collector/investiment_collector/api/urls.py:7-13`
- `/home/runner/work/investiment_collector/investiment_collector/fundos/urls.py:4-9`
- `/home/runner/work/investiment_collector/investiment_collector/config/urls.py:25-29`

---

## 6) Dados e domínio

Entidades centrais:
- Perfil e questionário: `PerfilInvestidor`, `Pergunta`, `Opcao`, `RespostaQuestionario`.
- Fundos e séries: `Fundo`, `FundoInformeDiario`, `FundoCarteira`.
- Simulação: `SimulacaoInvestimento`.
- Chat: `HistoricoChat`.

Pontos de modelagem importantes:
- unicidade por fundo/data em informe diário,
- unicidade por fundo/competência em carteira,
- unicidade por usuário/pergunta em respostas.

**Referências**
- `/home/runner/work/investiment_collector/investiment_collector/questionnaire/models.py:7-67`
- `/home/runner/work/investiment_collector/investiment_collector/fundos/models.py:6-57`
- `/home/runner/work/investiment_collector/investiment_collector/simulation/models.py:7-23`
- `/home/runner/work/investiment_collector/investiment_collector/chat/models.py:7-26`
- `/home/runner/work/investiment_collector/investiment_collector/fundos/migrations/0002_uniqueness_constraints.py:91-101`

---

## 7) Integração com CVM (dados reais)

O projeto inclui comando de ingestão que:
- importa cadastro de fundos,
- importa informe diário por período (últimos N meses),
- importa composição de carteira.

Também há estratégia de fallback para indisponibilidade de arquivos mensais.

**Referências**
- `/home/runner/work/investiment_collector/investiment_collector/README.md:204-241`
- `/home/runner/work/investiment_collector/investiment_collector/fundos/management/commands/importar_cvm.py:55-70`
- `/home/runner/work/investiment_collector/investiment_collector/fundos/management/commands/importar_cvm.py:131-197`
- `/home/runner/work/investiment_collector/investiment_collector/fundos/management/commands/importar_cvm.py:199-257`

---

## 8) Como o projeto foi desenvolvido (evolução provável)

Pelos arquivos e histórico de estrutura, o desenvolvimento seguiu este caminho:

1. **MVP funcional com templates e mocks** para validar fluxo e UX rapidamente.
2. **Formalização de contrato REST** para desacoplar frontend e backend.
3. **Evolução de frontend** para bundling moderno (Vite), modularização de JS e hardening (AbortController, redução de `innerHTML`).
4. **Evolução de schema** com migrações de dados e constraints de integridade.
5. **Preparação para dados reais CVM** via comandos de importação e bootstrap.

**Referências**
- `/home/runner/work/investiment_collector/investiment_collector/docs/contrato.md:10-21`
- `/home/runner/work/investiment_collector/investiment_collector/docs/frontend.md:19-30`
- `/home/runner/work/investiment_collector/investiment_collector/static/js/dashboard.js:1-8`
- `/home/runner/work/investiment_collector/investiment_collector/static/js/dashboard-funds.js:392-414`
- `/home/runner/work/investiment_collector/investiment_collector/fundos/migrations/0002_uniqueness_constraints.py:9-31`
- `/home/runner/work/investiment_collector/investiment_collector/core/management/commands/bootstrap_dev.py:36-45`

---

## 9) Por que essas escolhas fazem sentido

- **Arquitetura por apps + camadas**: facilita manutenção, testes e evolução por domínio.
- **SSR com JS modular**: entrega rápida no MVP com boa experiência interativa sem custo de SPA completa.
- **API com contrato explícito**: permite evolução incremental e integração mais previsível.
- **Mock-first + ingestão real**: reduz risco de produto, valida fluxo cedo e conecta com dado público quando maduro.
- **OpenAPI/Swagger**: melhora comunicação técnica entre backend, frontend e stakeholders.

**Referências**
- `/home/runner/work/investiment_collector/investiment_collector/docs/ARCHITECTURE.md:77-82`
- `/home/runner/work/investiment_collector/investiment_collector/templates/base.html:29-50`
- `/home/runner/work/investiment_collector/investiment_collector/docs/contrato.md:3-7`
- `/home/runner/work/investiment_collector/investiment_collector/config/urls.py:25-28`

---

## 10) Pontos de atenção para apresentação

- O projeto já entrega fluxo completo de MVP, mas com partes ainda educativas/simplificadas.
- A base técnica já suporta evolução para cenário mais realista (CVM, métricas, histórico, carteira).
- Maturidade de testes ainda é desigual (ex.: `fundos/tests.py` mais completo, vários apps com placeholders).

**Referências**
- `/home/runner/work/investiment_collector/investiment_collector/README.md:190-200`
- `/home/runner/work/investiment_collector/investiment_collector/fundos/tests.py:12-102`
- `/home/runner/work/investiment_collector/investiment_collector/chat/tests.py:1-3`
- `/home/runner/work/investiment_collector/investiment_collector/simulation/tests.py:1-3`
