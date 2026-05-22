# Melhorias no Frontend

## Stack Atual

| Camada         | Tecnologia                          |
| -------------- | ----------------------------------- |
| Templating     | Django Template Engine (DTL)        |
| CSS Framework  | Tailwind CSS v3 (build estático com purge) |
| CSS Custom     | `styles.css` (global) + `charts.css` + `chat.css` + `dark-mode.css` |
| JavaScript     | ES Modules → Vite (bundled em `static/dist/`) |
| Gráficos       | Chart.js + Lightweight Charts (npm)          |
| Build/Bundler  | Tailwind CLI + Vite (`npm run build`) — hashes automáticos via manifest.json |
| Gerenciador    | `package.json` com todas as deps npm         |

---

## 🔴 Críticas (Performance/Produção)

- [x] **Tailwind via CDN em produção** — Gera todo o CSS no browser, bloqueando renderização. Migrar para a CLI do Tailwind com build estático e purge.
- [x] **Mover dependências para npm** — Chart.js, Lightweight Charts e Tailwind estão via CDN sem versão fixa (exceto Lightweight). Instalar via npm e usar um bundler.
- [x] **Cache busting manual** — `dashboard.js?v=5` é frágil. Adotar um bundler que gere hashes nos arquivos.

## 🟡 Arquitetura JS

- [x] **Modularizar `dashboard.js` (963 linhas)** — Dividir em `dashboard-charts.js` e `dashboard-funds.js`.
- [x] **Remover duplicação** — `safeLoadSelectedFund` consolidado em `dashboard-helpers.js` e importado por `dashboard-funds.js` e `simulation.js`.
- [x] **Substituir `innerHTML` por `document.createElement`** — Mitiga risco XSS e é mais performático.
- [x] **Adicionar `AbortController`** — Requests concorrentes no dashboard (troca rápida de fundos) não têm cancelamento.
- [x] **Adotar um bundler leve** — Vite configurado com code splitting e manifest.

## 🟢 CSS

- [x] **Reduzir `!important`** — Removido de chat.css e dark-mode.css (especificidade por contexto era suficiente); mantido apenas em charts.css para sobrescrever estilos inline do Chart.js.
- [x] **Dividir `styles.css` (563 linhas)** — Separado em `charts.css`, `chat.css`, `dark-mode.css`.

## 🔵 Acessibilidade

- [x] **Flash de tema errado** — `<html class="dark">` hardcoded ignora preferência do usuário até o JS carregar. Usar script inline no `<head>` ou `prefers-color-scheme` no CSS.
- [x] **Navegação por teclado** — O resizer do sidebar usa apenas `pointerdown`, sem fallback para teclado (`ArrowLeft`/`ArrowRight`).

- [x] **Contraste** — `text-gray-400` em fundo escuro pode falhar WCAG.
## 🟣 Infra/Qualidade

- [x] **Adicionar linter** — ESLint + Prettier configurados; zero warnings/errors após limpeza de código morto e variáveis não utilizadas.
- [ ] **Testes frontend** — Zero testes JS (Jest, Vitest ou Cypress).
- [ ] **Sincronizar slider com datas reais** — Simulação usa `M0, M1, M2...` em vez de meses reais.

## ⚪ Extras (baixo esforço)

- [ ] **Animação no menu mobile** — Transição do nav mobile é abrupta (sem slide/fade).
- [ ] **Carregamento lazy do Chart.js** — Na simulação, Chart.js é carregado mesmo sem o usuário simular.
- [x] **Objeto lookup no chat** — `getHardcodedReply` removida (código morto, função nunca chamada).
