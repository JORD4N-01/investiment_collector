# Sistema Inteligente de Recomendação de Investimentos

Base (MVP) de um sistema web para identificar perfil de investidor, exibir um dashboard com cards/gráficos e permitir simulação de investimentos.

> Importante: este projeto é educacional e **não representa recomendação financeira**. A IA é **opcional** (Groq) e, sem `GROQ_API_KEY`, o assistente retorna uma mensagem de indisponibilidade.

---

## 📊 Fonte de dados (CVM)

Este projeto vai utilizar **Dados Abertos da Comissão de Valores Mobiliários (CVM)** como base do sistema.

> Nota de implementação: no **frontend/MVP inicial**, os dados podem ser **mockados (CVM-like)** para validar telas e fluxo. A sincronização/ingestão real dos datasets fica como etapa posterior.

### ✅ Datasets (obrigatórios/importantes)

1) **Base do sistema (OBRIGATÓRIO)** — *Fundos de Investimento + Classes e Subclasses de Cotas*
	- Uso: listar fundos, classificar por tipo/classe/subclasse
	- Base para: dashboard, perfil, explicações do assistente

2) **Histórico / Rentabilidade (OBRIGATÓRIO)** — *Informe Diário de Fundos (INF_DIARIO_FI)*
	- Uso: valor da cota por dia, patrimônio líquido
	- Base para: gráficos, simulação educativa e explicações

3) **Composição da carteira (IMPORTANTE)** — *Carteira dos Fundos (CARTEIRA_FI)*
	- Uso: em que o fundo investe e percentuais
	- Base para: explicações de risco/diversificação e contexto do assistente

---

## ✅ Tecnologias

- Backend: **Django (Python)**
- API: **Django REST Framework (DRF)**
- Documentação de API: **drf-spectacular (OpenAPI/Swagger)**
- Frontend: **Django Templates + HTML + CSS + JavaScript**
- Estilo: **Tailwind via CLI (build local)**
- Gráficos (MVP): **Chart.js + Lightweight Charts (via npm/Vite)**
- Dados: **CVM (Dados Abertos)** (no MVP inicial: mocks CVM-like)

---

## 🧱 Apps e responsabilidades

- `core`: landing page e páginas gerais
- `users`: autenticação mínima (login/cadastro) para usar usuários seedados
- `questionnaire`: questionário para calcular e persistir perfil
- `dashboard`: painel principal (cards + placeholders de gráficos + sidebar do chat)
- `chat`: interface do chat com IA (Groq opcional, com fallback quando não configurado)
- `simulation`: simulador (valores fictícios)
- `api`: roteamento central da API REST e padronização de exceções

Além da separação por apps, o código segue um padrão de **views finas** + camadas:

- `forms.py`: validação/normalização de entrada
- `services.py`: regras e cálculos (lógica)
- `selectors.py`: leitura/montagem de dados (queries/contexto)

Detalhes em: `ARCHITECTURE.md`.

---

## 🗺️ Rotas (MVP)

- `/` → Landing page
- `/login/` → Login
- `/registro/` → Cadastro
- `/auth/erro/` → Erro de autenticação (tela amigável)
- `/questionario/` → Questionário
- `/resultado/` → Resultado do perfil
- `/dashboard/` → Dashboard
- `/chat/` → Chat (tela dedicada)
- `/simulador/` → Simulador
- `/historico/` → Histórico de simulações

Docs (OpenAPI/Swagger):
- `/api/docs/`
- `/api/schema/`

API REST implementada (fase atual):
- `POST /api/questionario/`
- `GET /api/perfil/`
- `POST /api/simulador/`
- `POST /api/assistente/`
- `GET /api/fundos/`
- `GET /api/fundos/{cnpj}/`
- `GET /api/fundos/{cnpj}/historico/`
- `GET /api/fundos/{cnpj}/carteira/`

Formato padrão de erro da API:
- `{"error": {"code": "validation_error", "message": "...", "fields": {}}}`

---

## 🔁 Fluxo do MVP

1. Faça login em `/login/` (ou crie conta em `/registro/`).
2. Responda o **Questionário** em `/questionario/`.
3. Veja o **Resultado** em `/resultado/`.
4. Acesse o **Dashboard** em `/dashboard/` (gráficos + seleção de fundos via API + assistente).
5. Use o **Simulador** em `/simulador/` e salve simulações.
6. Veja o **Histórico** em `/historico/` e re-simule com os mesmos parâmetros.

---

## ▶️ Como rodar localmente

### 1) Criar/ativar ambiente virtual (opcional)

Se você já tem o `.venv` criado, pode pular.

No Windows (PowerShell):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

### 2) Instalar dependências

```powershell
pip install -r requirements.txt
```

### 2.1) Instalar dependências do frontend

```powershell
npm install
```

### 2.2) Configurar `.env`

Copie `.env.example` para `.env` e escolha um banco:

- **SQLite (mais rápido para rodar agora):**
	- `DATABASE_URL=sqlite:///db.sqlite3`
- **PostgreSQL (padrão do projeto):**
	- `DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/investiment_collector`

- **Groq (opcional):**
	- `GROQ_API_KEY=sua_chave_aqui`
	- `GROQ_MODEL=llama-3.3-70b-versatile`

Obs.: para Postgres, garanta que o serviço está rodando e que usuário/senha estão corretos.

### 3) Aplicar migrações

```powershell
python manage.py migrate
```

### 3.1) Build de assets (CSS/JS)

```powershell
npm run build
```

### 3.2) Carregar mock data (seed)

O projeto inclui fixtures centralizadas e um comando de seed para deixar o banco pronto para testes.

```powershell
python manage.py seed_mock_data --reset
```

Usuários de teste criados (senha: `teste123`):
- `conservador@teste.com`
- `moderado@teste.com`
- `arrojado@teste.com`

### 4) Subir o servidor

```powershell
python manage.py runserver 127.0.0.1:8000
```

Acesse: http://127.0.0.1:8000/

Para parar o servidor no Windows: **CTRL+BREAK**.

---

## 🎨 UI / Tailwind

O Tailwind é gerado via CLI e incluído no template base (`templates/base.html`).

- CSS base (gerado): `static/css/tailwind.css` (fonte: `static/css/tailwind.src.css`)
- CSS global: `static/css/styles.css` + `static/css/charts.css` + `static/css/chat.css` + `static/css/dark-mode.css`
- JS global (chat + scroll reveal): `static/js/main.js`
- Entradas Vite: `static/js/dashboard.js` e `static/js/simulation.js` → build em `static/dist/` com manifest
- Questionário: `static/js/questionnaire.js`

---

## 📁 Estrutura (resumo)

- `config/`: settings e roteamento principal
- `templates/`: base e componentes compartilhados (navbar/footer)
- `static/`: assets (CSS/JS)
- `core/templates/core/`: landing page
- `dashboard/templates/dashboard/`: dashboard
- `chat/templates/chat/`: chat (inclui sidebar reutilizável)

---

## 🚧 Próximos passos sugeridos (sem sair do escopo)

- Garantir dados reais (CVM) para histórico e carteira na UI.
- Evoluir o dashboard com filtros avançados de classe/subclasse.
- Completar testes do frontend (Vitest/Cypress).
- Refinar mensagens do assistente com mais contexto e limites de segurança.

---

## 📥 Dados CVM

Para popular o banco com dados reais de fundos de investimento:

```bash
python manage.py importar_cvm
```

O comando baixa automaticamente da CVM (sem necessidade de arquivos locais):

- ✅ Cadastro completo de fundos (`registro_fundo.csv`, `registro_classe.csv`, `registro_subclasse.csv`)
- ✅ Últimos **3 meses** de informe diário (valor de cota, patrimônio líquido, nº de cotistas)
- ✅ Composição de carteira do **mês mais recente**

Para importar mais meses de histórico:

```bash
python manage.py importar_cvm --meses 6
```

Para forçar a reimportação mesmo que os dados já existam no banco:

```bash
python manage.py importar_cvm --force
```

Saída esperada no terminal:

```
=== Importação CVM ===
  [1/3] ✓ Cadastro: X fundos importados
  [2/3] ✓ Informe diário: X registros importados (3 meses)
  [3/3] ✓ Carteira: X fundos importados
✓ Importação concluída.
```

> **Nota:** se um arquivo mensal não estiver disponível (404), o comando tenta automaticamente o mês anterior e continua sem travar as outras etapas.

---

## ⚠️ Aviso

Este projeto é um MVP educacional. Mesmo usando dados reais (CVM), qualquer análise é **descritiva** (baseada em dados históricos) e **não garante** resultados futuros.
