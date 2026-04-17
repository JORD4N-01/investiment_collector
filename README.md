# Sistema Inteligente de Recomendação de Investimentos

Base (MVP) de um sistema web para identificar perfil de investidor, exibir um dashboard com cards/gráficos e permitir simulação de investimentos.

> Importante: este projeto é educacional e **não representa recomendação financeira**. A “IA” pode estar **simulada** no MVP atual, mas os dados podem vir de fontes públicas.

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
- Frontend: **Django Templates + HTML + CSS + JavaScript**
- Estilo: **Tailwind via CDN** (fase inicial)
- Dados: **CVM (Dados Abertos)**

---

## 🧱 Apps e responsabilidades

- `core`: landing page e páginas gerais
- `users`: autenticação (placeholder por enquanto)
- `questionnaire`: questionário para calcular perfil (regra fictícia no MVP)
- `dashboard`: painel principal (cards + placeholders de gráficos + sidebar do chat)
- `chat`: interface do chat com IA (simulado)
- `simulation`: simulador (valores fictícios)

Além da separação por apps, o código segue um padrão de **views finas** + camadas:

- `forms.py`: validação/normalização de entrada
- `services.py`: regras e cálculos (lógica)
- `selectors.py`: leitura/montagem de dados (queries/contexto)

Detalhes em: `ARCHITECTURE.md`.

---

## 🗺️ Rotas (MVP)

- `/` → Landing page
- `/auth/login/` → Login (placeholder)
- `/questionario/` → Questionário
- `/dashboard/` → Dashboard
- `/chat/` → Chat (tela dedicada)
- `/simulacao/` → Simulação

---

## 🔁 Fluxo do MVP

1. Acesse o **Questionário** em `/questionario/`.
2. Envie o formulário para calcular um perfil (ex.: Conservador/Moderado/Arrojado).
3. O perfil é salvo em **session** e exibido no **Dashboard** em `/dashboard/`.
4. O dashboard usa uma base de fundos (inicialmente **mock**, depois CVM) para compor listagens e contexto.
5. Os gráficos e a simulação educativa usam séries históricas (inicialmente **mock**, depois **INF_DIARIO_FI**).
6. O chat pode funcionar com mensagens fixas + resposta simulada (JS) no MVP, evoluindo para respostas baseadas nos dados.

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

### 3) Aplicar migrações

```powershell
python manage.py migrate
```

### 3.1) Carregar mock data (seed)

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

Nesta fase, o Tailwind é carregado via CDN no template base (`templates/base.html`).

- CSS global mínimo: `static/css/styles.css`
- JS do chat simulado: `static/js/main.js`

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

- Persistir o perfil do investidor em um modelo (ex.: `InvestorProfile`) ao invés de `session`.
- Criar autenticação real (Django auth) e associar perfil ao usuário.
- Trocar placeholders de gráficos por uma lib simples (ex.: Chart.js) alimentada pelo **INF_DIARIO_FI**.
- Incluir classificação por **classe/subclasse de cotas** na listagem e no dashboard.
- Usar **CARTEIRA_FI** para explicar composição, diversificação e risco de forma educativa.
- Organizar Tailwind com build (opcional) quando o projeto crescer.

---

## ⚠️ Aviso

Este projeto é um MVP educacional. Mesmo usando dados reais (CVM), qualquer análise é **descritiva** (baseada em dados históricos) e **não garante** resultados futuros.
