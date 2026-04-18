# ⚙️ TODO — Backend
> **Plataforma de Educação Financeira**  
> **Prazo:** 06 de maio de 2026 · **Início:** 13 de abril de 2026  
> **Stack:** Python · Django · PostgreSQL · Dados Abertos CVM · **Assistente (mock)**

---

## 🗂 Legenda
- `[ ]` A fazer
- `[x]` Concluído
- `[~]` Em andamento
- `[!]` Prioritário / bloqueante

---

## ⚙️ SEMANA 1 — Setup, Modelos e Autenticação (13–20 abr)

### Setup inicial
- [x] Criar projeto Django (projeto já existe)
- [x] Criar app principal (`core`)
- [x] Configurar ambiente virtual (`venv`) e `requirements.txt`
- [x] Configurar `settings.py`:
  - [x] `INSTALLED_APPS`
  - [x] `TEMPLATES` apontando para `/templates`
  - [x] `STATIC_URL` e `STATICFILES_DIRS`
  - [x] Banco de dados (PostgreSQL para dev e produção)
  - [x] Leitura de `DATABASE_URL` do `.env` (ou variáveis de ambiente)
  - [x] `LANGUAGE_CODE = 'pt-br'` e `TIME_ZONE` (atual: `America/Sao_Paulo`)
- [x] Criar arquivo `.env` com variáveis sensíveis
- [x] Instalar e configurar `python-dotenv`
- [x] Adicionar `.env` ao `.gitignore` (e ignorar/remover `db.sqlite3` se existir no repositório)
- [ ] Subir PostgreSQL local (Docker ou serviço local) para desenvolvimento
- [ ] Criar banco/usuário local e definir `DATABASE_URL`
- [ ] Criar repositório Git e primeiro commit
- [ ] Instalar dependências base:
  ```
  django
  python-dotenv
  djangorestframework
  drf-spectacular
  dj-database-url
  requests (ou httpx)
  pandas (opcional, para parsing rápido)
  django-allauth (para Google OAuth)
  whitenoise (para arquivos estáticos em produção)
  gunicorn
  psycopg[binary]
  ```

### Contrato (alinhamento com frontend)
- [x] Criar/atualizar `contrato.md` (request/response em JSON) para permitir trabalho paralelo

### Variáveis de ambiente (mínimo)
- [ ] Definir `DATABASE_URL` (dev)
- [ ] Definir `SECRET_KEY` e `DEBUG`

### Integração CVM (dados abertos)
- [ ] Definir a estratégia de consumo dos dados (download de arquivos/datasets CVM)
- [ ] Criar módulo `cvm/` (ou app `cvm_data`) para:
  - [ ] download + cache local
  - [ ] parsing/normalização (CSV/ZIP)
  - [ ] versionamento do layout (caso a CVM altere colunas)
- [ ] Criar comandos `manage.py` (idempotentes) para sincronização:
  - [ ] base de fundos + classes/subclasses
  - [ ] INF_DIARIO_FI por período
  - [ ] CARTEIRA_FI por competência
- [ ] Definir política de atualização (ex.: diária para INF_DIARIO_FI; mensal para CARTEIRA_FI)

### Modelos do banco de dados
- [x] Modelo `PerfilInvestidor`
  ```
  usuario (OneToOne → User)
  tipo (conservador | moderado | arrojado)
  score (IntegerField)
  criado_em (DateTimeField)
  atualizado_em (DateTimeField)
  ```
- [x] Modelo `Pergunta`
  ```
  texto (CharField)
  categoria (objetivo | risco | horizonte | experiencia)
  ordem (IntegerField)
  ativa (BooleanField)
  ```
- [x] Modelo `Opcao`
  ```
  pergunta (ForeignKey → Pergunta)
  texto (CharField)
  pontuacao (IntegerField)
  ```
- [x] Modelo `RespostaQuestionario`
  ```
  usuario (ForeignKey → User)
  pergunta (ForeignKey → Pergunta)
  opcao (ForeignKey → Opcao)
  respondido_em (DateTimeField)
  ```
- [x] Modelo `SimulacaoInvestimento`
  ```
  usuario (ForeignKey → User)
  valor_inicial (DecimalField)
  aporte_mensal (DecimalField)
  prazo_meses (IntegerField)
  tipo_investimento (CharField)
  taxa_anual (DecimalField)
  valor_final (DecimalField)
  criado_em (DateTimeField)
  ```
- [x] Modelo `HistoricoChat`
  ```
  usuario (ForeignKey → User)
  role (user | assistant)
  conteudo (TextField)
  criado_em (DateTimeField)
  ```
- [ ] Modelos para dados CVM (mínimo necessário para o MVP)
  - [ ] `Fundo` (identificação + classificação por classe/subclasse)
  - [ ] `FundoInformeDiario` (data, valor da cota, patrimônio líquido, etc.)
  - [ ] `FundoCarteira` (competência, composição e percentuais)
- [ ] Executar `makemigrations` e `migrate`
- [x] Criar fixtures centralizadas (users/questionnaire/simulation/chat) + seed unificado
- [x] Registrar modelos no `admin.py`

### Autenticação
- [ ] Configurar `django-allauth` para autenticação Google
  - [ ] Criar app no Google Cloud Console (OAuth credentials)
  - [ ] Configurar `SOCIALACCOUNT_PROVIDERS` no `settings.py`
  - [ ] Configurar URLs do allauth
- [ ] Alternativa: autenticação padrão Django (e-mail + senha) como fallback
- [x] Alternativa: autenticação padrão Django (e-mail + senha) como fallback
- [x] View de login (`/login/`)
- [x] View de cadastro (`/registro/`)
- [ ] View de logout
- [x] Redirecionar para `/questionario/` após primeiro login
- [x] Redirecionar para `/dashboard/` nos logins seguintes (se já tiver perfil)
- [x] Decorator `@login_required` configurado como padrão nas views protegidas

### Dados do Questionário
- [ ] Definir as 10 perguntas do questionário com opções e pontuações
- [ ] Criar fixture `perguntas.json` com os dados
- [ ] Carregar fixture: `python manage.py loaddata perguntas`

---

## 🧠 SEMANA 2 — Lógica de Negócio e Endpoints (21–28 abr)

### Documentação da API (Swagger/OpenAPI)
- [x] Configurar DRF + `drf-spectacular`
- [x] Expor:
  - [x] `GET /api/schema/` (OpenAPI)
  - [x] `GET /api/docs/` (Swagger UI)
- [ ] Garantir que os endpoints implementados aparecem automaticamente na documentação

---

## ✅ Próximas etapas (curto prazo)

- [!] Gerar migrations dos apps (`questionnaire`, `chat`, `simulation`) e commitar os arquivos
- [!] Ajustar `DATABASE_URL` real no `.env` (usuário/senha) e validar conexão com Postgres
- [ ] Rodar `python manage.py migrate` e depois `python manage.py seed_mock_data --reset`
- [ ] Implementar autenticação real (pelo menos login Django básico) para usar os 3 usuários de teste no fluxo
- [ ] Implementar endpoints mínimos do contrato (`/api/questionario/`, `/api/perfil/`, `/api/simulador/`, `/api/assistente/`) com respostas mock e sem recomendação financeira

### Algoritmo de Classificação
- [ ] Implementar `calcular_score(respostas)` em `core/services.py`
  - [ ] Somar pontuação das opções escolhidas
  - [ ] Definir faixas: 0–30 = Conservador · 31–60 = Moderado · 61+ = Arrojado
- [ ] Implementar `classificar_perfil(score)` → retorna tipo do perfil
- [ ] Salvar resultado em `PerfilInvestidor`
- [ ] Testar algoritmo com diferentes combinações de respostas

### Endpoints da API (JSON)
Todos os endpoints retornam JSON e requerem autenticação.

- [ ] `POST /api/questionario/` — recebe respostas, calcula perfil, salva e retorna resultado
  ```json
  Request: { "respostas": [{"pergunta_id": 1, "opcao_id": 3}, ...] }
  Response: { "perfil": "moderado", "score": 45, "descricao": "..." }
  ```
- [ ] `GET /api/perfil/` — retorna perfil do usuário logado
  ```json
  Response: { "tipo": "moderado", "score": 45, "criado_em": "..." }
  ```
- [ ] `GET /api/investimentos/` — retorna tipos de investimento por perfil
  ```json
  Response: { "perfil": "moderado", "investimentos": [...], "alocacao": {...} }
  ```
- [ ] `GET /api/fundos/` — lista fundos (com filtros por classe/subclasse)
  ```json
  Response: { "count": 123, "results": [{"cnpj": "...", "nome": "...", "classe": "...", "subclasse": "..."}] }
  ```
- [ ] `GET /api/fundos/{cnpj}/` — detalhe do fundo (inclui classificação e campos básicos)
- [ ] `GET /api/fundos/{cnpj}/historico/` — série temporal (INF_DIARIO_FI)
  - parâmetros sugeridos: `inicio`, `fim`
- [ ] `GET /api/fundos/{cnpj}/carteira/` — composição (CARTEIRA_FI)
  - parâmetro sugerido: `competencia`
- [ ] `POST /api/simulador/` — recebe parâmetros, calcula e salva simulação
  ```json
  Request: { "valor_inicial": 1000, "aporte_mensal": 200, "prazo_meses": 24, "tipo": "cdi" }
  Response: { "valor_final": 1587.23, "juros_acumulados": 387.23, "evolucao": [...] }
  ```
- [ ] `GET /api/simulacoes/` — retorna histórico de simulações do usuário
- [ ] `POST /api/assistente/` — recebe mensagem, retorna resposta da IA
  ```json
  Request: { "mensagem": "O que é CDI?", "historico": [...] }
  Response: { "resposta": "CDI é..." }
  ```
- [ ] Configurar `CORS` se frontend e backend rodarem em portas diferentes

### Lógica do Simulador
- [ ] Implementar simulação educativa com base em dados históricos
  - [ ] Derivar retornos a partir do **INF_DIARIO_FI** (ex.: variação de cota)
  - [ ] Retornar evolução no tempo (array para o gráfico)
- [ ] Salvar simulação no modelo `SimulacaoInvestimento`

### Dados de Investimentos
- [ ] Derivar “universo de investimentos” a partir da base de **Fundos + Classe/Subclasse**
- [ ] (Opcional) manter um mapeamento educativo perfil → classes/subclasses permitidas

### Assistente (mock, sem LLM por enquanto)
- [ ] Criar `core/assistente.py` com função `gerar_resposta(mensagem, historico, perfil_usuario)`
  - [ ] Implementar respostas mock (FAQ + regras simples) para testes
  - [ ] Incluir contexto do perfil do usuário nas respostas (quando disponível)
  - [ ] Não dar recomendações financeiras reais (somente explicações educativas)
- [ ] Salvar interações em `HistoricoChat`
- [ ] Limitar histórico considerado (últimas 10 mensagens)
- [ ] (Futuro) Alternar para provedor real de IA via feature flag/config

---

## 🚀 SEMANA 3 — Integração, Testes e Deploy (29 abr–6 mai)

### Integração com Frontend
- [ ] Verificar que todos os endpoints retornam o formato acordado em `contrato.md`
- [ ] Testar cada endpoint com os dados reais do frontend
- [ ] Ajustar serialização de datas e decimais (formato JSON)
- [ ] Tratar erros e retornar mensagens claras (400, 401, 404, 500)
- [ ] Validar CSRF nos endpoints (ou usar `@csrf_exempt` com JWT)

### Views e Templates
- [x] View da landing page (`/`) — serve home
- [x] View do login (`/login/`)
- [x] View do cadastro (`/registro/`)
- [x] View do questionário (`/questionario/`) — requer login
- [x] View do resultado (`/resultado/`) — requer login
- [x] View do dashboard (`/dashboard/`) — requer login
- [x] View do simulador (`/simulador/`) — requer login
- [x] View do histórico (`/historico/`) — requer login
- [x] Configurar `urls.py` com todas as rotas

### Segurança
- [ ] Garantir que todas as views protegidas exigem login
- [ ] Garantir que usuário só acessa seus próprios dados
- [ ] Configurar `SECRET_KEY` via variável de ambiente
- [ ] Configurar `ALLOWED_HOSTS` para produção
- [ ] Configurar `DEBUG = False` em produção

### Testes
- [ ] Testar algoritmo de scoring com casos extremos
- [ ] Testar endpoint do questionário (completo, incompleto, inválido)
- [ ] Testar simulador com valores zerados e extremos
- [ ] Testar assistente (mock) (resposta normal, entradas vazias/ruins)
- [ ] Testar fluxo completo autenticado de ponta a ponta

### Deploy
- [ ] Escolher plataforma: **Railway** (recomendado) ou Render
- [ ] Configurar PostgreSQL em produção
- [ ] Configurar variáveis de ambiente na plataforma:
  ```
  SECRET_KEY
  DEBUG=False
  DATABASE_URL
  GOOGLE_CLIENT_ID
  GOOGLE_CLIENT_SECRET
  ALLOWED_HOSTS
  ```
- [ ] Configurar `whitenoise` para servir arquivos estáticos
- [ ] Executar `collectstatic`
- [ ] Executar migrações em produção
- [ ] Carregar fixtures em produção (`loaddata perguntas`)
- [ ] Testar sistema completo na URL pública
- [ ] Configurar domínio (opcional)

---

## 📌 Notas
- Manter `contrato.md` atualizado sempre que um endpoint mudar
- Usar `JsonResponse` ou `rest_framework` para retornar JSON
- Admin Django (`/admin`) é útil para gerenciar perguntas e ver dados sem interface
- A IA nunca toma decisões — apenas explica dados já calculados pelo algoritmo