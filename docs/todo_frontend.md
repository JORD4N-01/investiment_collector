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
- [ ] Configurar Chart.js via CDN
- [ ] Criar `mock-data.js` como **fonte principal inicial** (CVM-like) para desenvolvimento

### Landing Page
- [x] Estrutura e hero section
- [ ] Seção "Como funciona" (passos numerados)
- [ ] Seção "Funcionalidades" (cards)
- [ ] Seção "Perfis de investidor" (conservador, moderado, arrojado)
- [ ] Seção CTA final com botão de login Google
- [ ] Footer
- [ ] Responsividade mobile
- [ ] Animações de scroll reveal

### Autenticação
- [ ] Tela de login (`/login`)
  - [ ] Botão "Entrar com Google" (layout)
  - [ ] Formulário alternativo (e-mail + senha)
  - [ ] Link para cadastro
- [ ] Tela de cadastro (`/registro`)
  - [ ] Formulário (nome, e-mail, senha)
  - [ ] Validação visual de campos
- [ ] Tela de erro de autenticação (mensagem amigável)
- [ ] Responsividade mobile

### Questionário
- [ ] Tela do questionário (`/questionario`)
  - [ ] Layout de uma pergunta por vez (stepper/wizard)
  - [ ] Barra de progresso visual
  - [ ] Opções de resposta clicáveis (não inputs padrão)
  - [ ] Botões "Anterior" e "Próxima"
  - [ ] Animação de transição entre perguntas
  - [ ] Tela de carregamento após submissão ("Analisando seu perfil...")
- [ ] Responsividade mobile

---

## 📊 SEMANA 2 — Dashboard, Gráficos e Simulador (21–28 abr)

### Resultado do Perfil
- [ ] Tela de resultado (`/resultado`)
  - [ ] Card de perfil com nome, descrição e ícone (conservador/moderado/arrojado)
  - [ ] Score visual (barra ou gauge)
  - [ ] Lista de investimentos compatíveis com o perfil
  - [ ] Botão "Ver meu dashboard"
  - [ ] Botão "Refazer questionário"

### Dashboard
- [ ] Layout principal do dashboard (`/dashboard`)
  - [ ] Navbar lateral ou superior com navegação interna
  - [ ] Header com nome do usuário e perfil atual
  - [ ] Área de conteúdo principal (gráficos)
  - [ ] Sidebar direita (assistente IA)
- [ ] Gráficos por perfil com dados **mockados** (CVM-like):
  - [ ] Gráfico de alocação recomendada (pizza/donut — Chart.js)
  - [ ] Gráfico de evolução patrimonial (linha — Chart.js)
  - [ ] Gráfico comparativo risco x retorno (barra — Chart.js)
- [ ] Listagem/seleção de fundos (mock) com filtros por **classe/subclasse**
- [ ] Exibir composição do fundo (mock inspirado em CARTEIRA_FI) em formato resumido (percentuais principais)
- [ ] Cards de resumo (rentabilidade estimada, risco, prazo recomendado)
- [ ] Filtros de visualização (ex: curto/médio/longo prazo)
- [ ] Responsividade mobile (sidebar colapsável)

### Sidebar do Assistente IA
- [ ] Layout da sidebar direita
  - [ ] Avatar e nome do assistente
  - [ ] Área de mensagens (scroll)
  - [ ] Campo de input de texto
  - [ ] Botão de envio
  - [ ] Mensagem de boas-vindas contextualizada ao perfil
- [ ] Estilo de bolhas de mensagem (usuário vs assistente)
- [ ] Indicador de "digitando..." (loading)
- [ ] Botão para colapsar/expandir sidebar
- [ ] Resposta do assistente **simulada no frontend** (sem endpoint)
  - [ ] Usar contexto do fundo selecionado (cnpj/classe/subclasse) para personalizar a resposta

### Simulador
- [ ] Tela do simulador (`/simulador`)
  - [ ] Campos: valor inicial, aporte mensal, prazo, tipo de investimento
  - [ ] Slider visual para valor e prazo
  - [ ] Seletor de tipo de investimento (renda fixa, variável, misto)
  - [ ] Botão "Simular"
  - [ ] Área de resultado:
    - [ ] Valor final estimado (destaque)
    - [ ] Juros acumulados
    - [ ] Gráfico de evolução ao longo do tempo (linha — Chart.js)
  - [ ] Aviso claro: *"Simulação educativa. Não representa rentabilidade real."*
  - [ ] Botão "Salvar simulação"
  - [ ] Lógica de simulação no frontend com dados **mockados** (série temporal inspirada no INF_DIARIO_FI)
- [ ] Responsividade mobile

---

## 🔗 SEMANA 3 — Integração, Polimento e Deploy (29 abr–6 mai)

### Integração com Backend (futuro)
- [ ] Substituir `mock-data.js` por chamadas reais à API (quando backend estiver pronto)
- [ ] Conectar autenticação e persistência (quando existir)
- [ ] Conectar questionário/perfil/dashboard/simulador/assistente à API
- [ ] Tratar erros e estados de loading das chamadas

### Histórico
- [ ] Tela de histórico (`/historico`)
  - [ ] Lista de simulações anteriores
  - [ ] Data, tipo de investimento e resultado resumido
  - [ ] Botão para re-simular com os mesmos parâmetros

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

- [!] Implementar autenticação real mínima (ou integrar com backend) para testar com usuários seed:
  - `conservador@teste.com` / `teste123`
  - `moderado@teste.com` / `teste123`
  - `arrojado@teste.com` / `teste123`
- [ ] Implementar questionário (UI) usando perguntas/opções (inicialmente pode consumir endpoint ou mock)
- [ ] Exibir perfil e score no dashboard (dados mock/seed até API ficar pronta)
- [ ] Conectar sidebar do chat para exibir histórico seed e enviar mensagens (mock)