# Frontend Todo List

## 🎯 Visão Geral
Refatoração completa do frontend com foco em UX, rotas, autenticação obrigatória e identidade visual.

---

## 🔐 Autenticação & Acesso

- [ ] **Implementar rota de proteção de página**
  - Redirecionar usuários não autenticados para landing page
  - Bloquear acesso direto a dashboard, simulador e outras áreas protegidas
  
- [ ] **Landing Page como entrada única**
  - Remover link direto para dashboard
  - Remover link direto para simulador
  - Apenas usuários autenticados veem essas telas

---

## 🏠 Home / Landing Page

- [ ] **Corrigir Home Page**
  - Remover informações desnecessárias
  - Manter apenas essencial para conversão

- [ ] **Transformar em Landing Page com rotas**
  - Rota 1: Apresentação da plataforma
  - Rota 2: Tela de Funcionalidades
  - Rota 3: Página de login/cadastro

- [ ] **Remover seções**
  - [ ] Tela "Como Funciona" (consolidar em Funcionalidades)
  - [ ] Tela "Sobre"
  - [ ] Modo escuro (manter tema atual)

---

## 📝 Fluxo de Cadastro & Questionário

- [ ] **Após criar conta**
  - Redirecionar obrigatoriamente para questionário de perfil
  - Não permitir acesso a outras telas sem completar

- [ ] **Tela Questionário**
  - Remover efeito branco após selecionar opção (feedback visual melhorado)
  - Melhorar UX da seleção de respostas
  - Validar preenchimento de todos os campos

- [ ] **Tela de Resultados**
  - Remover textos mockdados
  - Exibir perfil real baseado nas respostas (Iniciante, Moderado ou Arrojado)
  - Mostrar recomendações personalizadas

---

## 💰 Dashboard

- [ ] **Gráficos Funcionais**
  - Gráficos devem variar de acordo com o fundo escolhido
  - Implementar atualização em tempo real ao selecionar fundo

- [ ] **Composição do Fundo**
  - Investigar por que não está aparecendo (verificar dados na API)
  - Aplicar fix se necessário no backend/frontend

- [ ] **Cards de Informações**
  - Rentabilidade (12m)
  - Risco
  - Prazo
  - Verificar responsividade (possível problema de dimensão/tamanho dos cards)
  - Aumentar tamanho se necessário

- [ ] **Botão para Simulador**
  - Adicionar CTA (Call-to-Action) para ir ao simulador
  - Posicionamento estratégico no layout

---

## 🎯 Recomendações Personalizadas por Perfil

- [ ] **Filtrar fundos por perfil do usuário**
  - Perfil: **Iniciante** → Fundos conservadores
  - Perfil: **Moderado** → Fundos balanceados
  - Perfil: **Arrojado** → Fundos agressivos

- [ ] **Exibir apenas fundos relevantes**
  - Com base no questionário respondido
  - Se possível, ordenar por relevância/compatibilidade

---

## 🤖 Sidebar da IA (Assistente)

- [ ] **Melhorar UI/UX**
  - Redesenhar interface do chat
  
- [ ] **Repositionar Sidebar**
  - Mover para lado direito (similar a VS Code)
  - Remover cabeçalho acima para melhorar visualização
  - Aumentar espaço útil da página

- [ ] **Melhorias de Usabilidade**
  - Scroll melhorado
  - Tema coerente com o resto da app
  - Animações suaves

---

## 🎨 Identidade Visual

- [ ] **Criar/Definir Identidade Visual**
  - Paleta de cores consistente
  - Tipografia unificada
  - Componentes reutilizáveis
  - Guia de estilos (design tokens)

- [ ] **Aplicar em todas as telas**
  - Landing page
  - Questionário
  - Dashboard
  - Simulador
  - Sidebar IA

---

## 📋 Checklist de Remocões

- [] Remover tela "Como Funciona"
- [] Remover tela "Sobre"
- [] Remover link direto para dashboard (manter apenas para autenticados)
- [] Remover link direto para simulação (manter apenas para autenticados)
- [] Remover modo escuro (se estava implementado)

---

## 🔄 Priorização Sugerida

1. **P0 (Crítico):** Autenticação obrigatória + bloqueio de rotas
2. **P1 (Alto):** Landing page + fluxo de cadastro + questionário
3. **P2 (Médio):** Dashboard funcional + filtro por perfil + sidebar IA
4. **P3 (Baixo):** Identidade visual + refinamentos

---

## 📝 Notas

- Manter responsividade em todas as telas
- Testar fluxo completo: cadastro → questionário → dashboard
- Validar dados da API antes de renderizar
- Considerar loading states e error handling
