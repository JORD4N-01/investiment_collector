# 🎨 TODO — Frontend
> **Plataforma de Educação Financeira**  
> **Prazo:** 06 de maio de 2026 · **Início:** 13 de abril de 2026  
> **Stack:** HTML · CSS · JavaScript · Chart.js · Bootstrap ou Tailwind

---

## 🗂 Legenda
- `[ ]` A fazer
- `[x]` Concluído
- `[~]` Em andamento
- `[!]` Prioritário / bloqueante

---

## ⚙️ SEMANA 1 — Estrutura e Telas Estáticas (13–20 abr)

### Setup inicial
- [x] Definir estrutura de pastas do projeto (`/templates`, `/static/css`, `/static/js`)
- [x] Escolher e configurar framework CSS (Tailwind via CDN)
- [x] Criar `base.html` com layout base (navbar, footer, bloco de conteúdo)
- [x] CSS global mínimo (`static/css/styles.css`) e JS (`static/js/main.js`)
- [ ] Importar fontes e definir paleta de cores no CSS global
- [x] Configurar Chart.js via CDN (dashboard e simulador)
- [x] Criar `mock-data.js` como **fonte principal inicial** (CVM-like) para desenvolvimento

### Landing Page
- [x] Estrutura e hero section
- [x] Seção "Como funciona" (passos numerados)
- [x] Seção "Funcionalidades" (cards)
- [x] Seção "Perfis de investidor" (conservador, moderado, arrojado)
- [x] Seção CTA final com botão de login Google (layout)
- [x] Footer
- [~] Responsividade mobile
- [x] Animações de scroll reveal

### Autenticação
- [x] Tela de login (`/login`)
  - [x] Botão "Entrar com Google" (layout)
  - [x] Formulário alternativo (e-mail + senha)
  - [x] Link para cadastro
- [x] Tela de cadastro (`/registro`)
  - [x] Formulário (nome, e-mail, senha)
  - [x] Validação visual de campos
- [x] Tela de erro de autenticação (mensagem amigável)
- [~] Responsividade mobile

### Questionário
- [x] Tela do questionário (`/questionario`)
  - [x] Layout de uma pergunta por vez (stepper/wizard)
  - [x] Barra de progresso visual
  - [x] Opções de resposta clicáveis (não inputs padrão)
  - [x] Botões "Anterior" e "Próxima"
  - [x] Animação de transição entre perguntas
  - [x] Tela de carregamento após submissão ("Analisando seu perfil...")
- [~] Responsividade mobile

---

## 📊 SEMANA 2 — Dashboard, Gráficos e Simulador (21–28 abr)

### Resultado do Perfil
- [x] Tela de resultado (`/resultado`)
  - [x] Card de perfil com nome, descrição e ícone (conservador/moderado/arrojado)
  - [x] Score visual (barra)
  - [x] Lista de investimentos compatíveis com o perfil
  - [x] Botão "Ver meu dashboard"
  - [x] Botão "Refazer questionário"

### Dashboard
- [x] Layout principal do dashboard (`/dashboard`)
  - [x] Navbar superior com navegação
  - [x] Header com nome do usuário e perfil atual
  - [x] Área de conteúdo principal (gráficos)
  - [x] Sidebar direita (assistente IA)
- [x] Gráficos por perfil com dados **mockados** (CVM-like):
  - [x] Gráfico de alocação recomendada (donut — Chart.js)
  - [x] Gráfico de evolução patrimonial (linha — Chart.js)
  - [x] Gráfico comparativo risco x retorno (barra — Chart.js)
- [x] Listagem/seleção de fundos (mock) com filtros por **classe/subclasse**
- [x] Exibir composição do fundo (mock inspirado em CARTEIRA_FI) em formato resumido (percentuais principais)
- [x] Cards de resumo (rentabilidade estimada, risco, prazo recomendado)
- [ ] Filtros de visualização (ex: curto/médio/longo prazo)
- [~] Responsividade mobile (sidebar colapsável)

### Sidebar do Assistente IA
- [x] Layout da sidebar direita
  - [x] Avatar e nome do assistente
  - [x] Área de mensagens (scroll)
  - [x] Campo de input de texto
  - [x] Botão de envio
  - [x] Mensagem de boas-vindas contextualizada ao perfil
- [x] Estilo de bolhas de mensagem (usuário vs assistente)
- [x] Indicador de "digitando..." (loading)
- [x] Botão para colapsar/expandir sidebar
- [x] Resposta do assistente **simulada no frontend** (sem endpoint)
  - [x] Usar contexto do fundo selecionado (cnpj/classe/subclasse) para personalizar a resposta

### Simulador
- [x] Tela do simulador (`/simulador`)
  - [x] Campos: valor inicial, aporte mensal, prazo, tipo de investimento
  - [x] Slider visual para valor e prazo
  - [x] Seletor de tipo de investimento (renda fixa, variável, misto)
  - [x] Botão "Simular"
  - [x] Área de resultado:
    - [x] Valor final estimado (destaque)
    - [x] Juros acumulados
    - [x] Gráfico de evolução ao longo do tempo (linha — Chart.js)
  - [x] Aviso claro: *"Simulação educativa. Não representa rentabilidade real."*
  - [x] Botão "Salvar simulação"
  - [x] Lógica de simulação no frontend com dados **mockados** (série temporal inspirada no INF_DIARIO_FI)
- [~] Responsividade mobile

---

## 🔗 SEMANA 3 — Integração, Polimento e Deploy (29 abr–6 mai)

### Integração com Backend (futuro)
- [ ] Substituir `mock-data.js` por chamadas reais à API (quando backend estiver pronto)
- [ ] Conectar autenticação e persistência (quando existir)
- [ ] Conectar questionário/perfil/dashboard/simulador/assistente à API
- [ ] Tratar erros e estados de loading das chamadas

### Histórico
- [x] Tela de histórico (`/historico`)
  - [x] Lista de simulações anteriores
  - [x] Data, tipo de investimento e resultado resumido
  - [x] Botão para re-simular com os mesmos parâmetros

### Polimento Visual
- [ ] Revisar consistência visual em todas as páginas
- [ ] Verificar responsividade em mobile (320px, 375px, 768px)
- [ ] Adicionar feedbacks visuais (toasts de sucesso/erro)
- [ ] Melhorar microinterações (hover states, transições)
- [ ] Revisar tipografia e espaçamento geral
- [ ] Testar em diferentes navegadores (Chrome, Firefox, Safari)

### Testes Frontend
- [ ] Fluxo completo: landing → login → questionário → resultado → dashboard
- [ ] Testar com os 3 perfis (conservador, moderado, arrojado)
- [ ] Testar simulador com valores extremos (R$0, 1 mês, 50 anos)
- [ ] Verificar que rotas protegidas redirecionam para login
- [ ] Verificar todos os links e botões

---

## 📌 Notas
- Usar `mock-data.js` com a mesma estrutura que o backend vai retornar (alinhado com `contrato.md`)
- Priorizar fluxo funcional antes de animações e detalhes visuais
- Sidebar da IA pode ser um componente incluído via `{% include %}` no template base do dashboard

---

## ✅ Próximas etapas (curto prazo)
- [x] Implementar autenticação real mínima (login/cadastro) para testar com usuários seed
- [x] Implementar questionário (UI) usando perguntas/opções (fixtures via seed)
- [x] Exibir perfil e score no dashboard (dados seed + mocks)
- [x] Conectar sidebar do chat para exibir histórico seed e enviar mensagens (mock)