/**
 * Theme Manager - Gerencia a alternância entre modo claro e escuro
 * Usa localStorage para persistir a preferência do usuário
 */

(function () {
  const THEME_KEY = 'investiment-theme';
  const DARK_CLASS = 'dark';

  /**
   * Obtém o tema preferido pelo usuário ou do sistema
   */
  function getPreferredTheme() {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored) {
      return stored;
    }

    // Se não houver preferência salva, verificar preferência do sistema
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }

    return 'light';
  }

  /**
   * Aplica o tema ao documento
   */
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    return el;
  }

  const SUN_SHAPE = [
    ['circle', { cx: '12', cy: '12', r: '5' }],
    ['line', { x1: '12', y1: '1', x2: '12', y2: '3' }],
    ['line', { x1: '12', y1: '21', x2: '12', y2: '23' }],
    ['line', { x1: '4.22', y1: '4.22', x2: '5.64', y2: '5.64' }],
    ['line', { x1: '18.36', y1: '18.36', x2: '19.78', y2: '19.78' }],
    ['line', { x1: '1', y1: '12', x2: '3', y2: '12' }],
    ['line', { x1: '21', y1: '12', x2: '23', y2: '12' }],
    ['line', { x1: '4.22', y1: '19.78', x2: '5.64', y2: '18.36' }],
    ['line', { x1: '18.36', y1: '5.64', x2: '19.78', y2: '4.22' }],
  ];

  const MOON_SHAPE = [
    ['path', { d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z' }],
  ];

  function applyTheme(theme) {
    document.documentElement.classList.remove('dark', 'light');
    document.documentElement.classList.add(theme);
    setCookie('theme', theme, 365);

    const button = document.getElementById('theme-toggle-btn');
    if (!button) return;

    const icon = button.querySelector('svg');
    const label = button.querySelector('span');

    if (theme === 'dark') {
      button.setAttribute('aria-label', 'Ativar modo claro');
      if (label) label.textContent = 'Claro';
      if (icon) {
        icon.replaceChildren(...SUN_SHAPE.map(([tag, attrs]) => svgEl(tag, attrs)));
      }
    } else {
      button.setAttribute('aria-label', 'Ativar modo escuro');
      if (label) label.textContent = 'Escuro';
      if (icon) {
        icon.replaceChildren(...MOON_SHAPE.map(([tag, attrs]) => svgEl(tag, attrs)));
      }
    }
  }

  /**
   * Alterna entre temas claro e escuro
   */
  function toggleTheme() {
    const currentTheme = localStorage.getItem(THEME_KEY) || 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(newTheme);
  }

  /**
   * Inicializa o gerenciador de temas
   */
  function init() {
    const theme = getPreferredTheme();
    applyTheme(theme);

    // Adicionar event listener ao botão
    const button = document.getElementById('theme-toggle-btn');
    if (button) {
      button.addEventListener('click', toggleTheme);
    }

    // Monitorar mudanças na preferência do sistema
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem(THEME_KEY)) {
          applyTheme(e.matches ? 'dark' : 'light');
        }
      });
    }
  }

  // Inicializar quando o DOM estiver pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expor função global para uso manual
  window.toggleTheme = toggleTheme;
})();
