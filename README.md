# Sistema Inteligente de Recomendação de Investimentos

Base (MVP) de um sistema web para identificar perfil de investidor, exibir um dashboard com cards/gráficos (placeholders), oferecer um chat com IA **simulado** e permitir simulação de investimentos com valores fictícios.

> Importante: este projeto **não** integra APIs externas e **não** implementa IA real. O foco é estrutura, navegação e interface.

---

## ✅ Tecnologias

- Backend: **Django (Python)**
- Frontend: **Django Templates + HTML + CSS + JavaScript**
- Estilo: **Tailwind via CDN** (fase inicial)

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
4. O chat funciona com mensagens fixas + resposta simulada (JS).
5. A simulação calcula uma projeção simples com taxa anual **totalmente fictícia**.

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
- Trocar placeholders de gráficos por uma lib simples (ex.: Chart.js) **sem** integração externa.
- Organizar Tailwind com build (opcional) quando o projeto crescer.

---

## ⚠️ Aviso

Este projeto é apenas um MVP de interface/fluxo e **não representa recomendação financeira**.
