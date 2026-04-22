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
  function applyTheme(theme) {
    const html = document.documentElement;

    if (theme === 'dark') {
      html.classList.add(DARK_CLASS);
      document.body.classList.add('bg-slate-950', 'text-slate-50');
      document.body.classList.remove('bg-slate-50', 'text-slate-900');
    } else {
      html.classList.remove(DARK_CLASS);
      document.body.classList.add('bg-slate-50', 'text-slate-900');
      document.body.classList.remove('bg-slate-950', 'text-slate-50');
    }

    localStorage.setItem(THEME_KEY, theme);
    updateThemeButton(theme);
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
   * Atualiza o ícone do botão de tema
   */
  function updateThemeButton(theme) {
    const button = document.getElementById('theme-toggle-btn');
    if (!button) return;

    const icon = button.querySelector('svg');
    const label = button.querySelector('span');

    if (theme === 'dark') {
      // Mostrar ícone de sol (para modo claro)
      button.setAttribute('aria-label', 'Ativar modo claro');
      if (label) label.textContent = 'Claro';

      // Substituir ícone de lua por sol
      if (icon) {
        icon.innerHTML = `
          <circle cx="12" cy="12" r="5"></circle>
          <line x1="12" y1="1" x2="12" y2="3"></line>
          <line x1="12" y1="21" x2="12" y2="23"></line>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
          <line x1="1" y1="12" x2="3" y2="12"></line>
          <line x1="21" y1="12" x2="23" y2="12"></line>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
        `;
      }
    } else {
      // Mostrar ícone de lua (para modo escuro)
      button.setAttribute('aria-label', 'Ativar modo escuro');
      if (label) label.textContent = 'Escuro';

      // Substituir ícone de sol por lua
      if (icon) {
        icon.innerHTML = `
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
        `;
      }
    }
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
