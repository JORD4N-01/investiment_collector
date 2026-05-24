(function () {
  const SUGGESTIONS = {
    dashboard_no_fund: ['O que é CDI?', 'O que é renda fixa?', 'Como usar o dashboard?'],
    dashboard_with_fund: [
      'Esse fundo é adequado para meu perfil?',
      'O que esse fundo tem dentro?',
      'Qual é o risco desse fundo?',
    ],
    simulation_done: ['Esse rendimento é bom?', 'O que são juros compostos?', 'Vale a pena aumentar o aporte?'],
  };

  function getCurrentPageContext() {
    const path = window.location.pathname || '';
    if (path.includes('/simulador/')) {
      return 'simulation';
    }
    if (path.includes('/dashboard/') || document.querySelector('[data-funds-root]')) {
      return 'dashboard';
    }
    return 'other';
  }

  function hasFundSelected() {
    if (window.fundoAtual) return true;
    try {
      const raw = localStorage.getItem('selectedFund');
      if (!raw) return false;
      const fund = JSON.parse(raw);
      return !!(fund && fund.cnpj);
    } catch {
      return false;
    }
  }

  function createBubble(role, text) {
    const wrapper = document.createElement('div');
    const bubble = document.createElement('div');

    if (role === 'user') {
      wrapper.className = 'mb-3 flex justify-end';
      bubble.className = 'max-w-[85%] rounded-2xl bg-green-600 px-4 py-2 text-sm text-white';
    } else {
      wrapper.className = 'mb-3 flex justify-start';
      bubble.className = 'max-w-[85%] rounded-2xl bg-gray-800 px-4 py-2 text-sm text-white';
    }

    wrapper.dataset.role = role;
    bubble.textContent = text;
    wrapper.appendChild(bubble);
    return wrapper;
  }

  function clearSuggestions(chatRoot) {
    if (!chatRoot) return;
    const pillsContainer = chatRoot.querySelector('[data-suggestions-pills]');
    const suggestionsWrapper = chatRoot.querySelector('[data-chat-suggestions]');

    if (pillsContainer) {
      while (pillsContainer.firstChild) {
        pillsContainer.removeChild(pillsContainer.firstChild);
      }
    }
    if (suggestionsWrapper) {
      suggestionsWrapper.classList.add('hidden');
      suggestionsWrapper.style.display = 'none';
    }
  }

  function showSuggestions(chatRoot, suggestionsKey) {
    if (!chatRoot) return;
    const suggestions = SUGGESTIONS[suggestionsKey];
    if (!suggestions || !suggestions.length) return;

    const pillsContainer = chatRoot.querySelector('[data-suggestions-pills]');
    const suggestionsWrapper = chatRoot.querySelector('[data-chat-suggestions]');
    const form = chatRoot.querySelector('[data-chat-form]');

    if (!pillsContainer) return;

    clearSuggestions(chatRoot);

    if (suggestionsWrapper) {
      suggestionsWrapper.classList.remove('hidden');
      suggestionsWrapper.style.display = '';
    }

    suggestions.forEach(function (text) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className =
        'rounded-full border border-slate-700/70 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-200 hover:border-slate-500 hover:bg-slate-800/80 transition-all duration-150';
      pill.textContent = text;

      pill.addEventListener('click', function () {
        if (!form) return;
        const input = form.querySelector('input[name="message"]');
        if (!input) return;

        input.value = text;

        const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
        form.dispatchEvent(submitEvent);
      });

      pillsContainer.appendChild(pill);
    });
  }

  function updateSuggestionsByContext(chatRoot) {
    const page = getCurrentPageContext();

    if (page === 'simulation') {
      showSuggestions(chatRoot, 'simulation_done');
      return;
    }

    if (page === 'dashboard') {
      if (hasFundSelected()) {
        showSuggestions(chatRoot, 'dashboard_with_fund');
      } else {
        showSuggestions(chatRoot, 'dashboard_no_fund');
      }
      return;
    }

    clearSuggestions(chatRoot);
  }

  function getCookie(name) {
    if (!document.cookie) return null;
    const cookies = document.cookie.split(';');
    for (let i = 0; i < cookies.length; i += 1) {
      const cookie = cookies[i].trim();
      if (cookie.startsWith(name + '=')) {
        return decodeURIComponent(cookie.slice(name.length + 1));
      }
    }
    return null;
  }

  function safeLoadSelectedFund() {
    try {
      const raw = localStorage.getItem('selectedFund');
      if (!raw) return null;
      const fund = JSON.parse(raw);
      if (!fund || !fund.cnpj) return null;
      return fund;
    } catch {
      return null;
    }
  }

  function getContext(root) {
    const profileLabel = root.getAttribute('data-profile-label') || 'Moderado';
    const fund = safeLoadSelectedFund();
    return { profileLabel, fund };
  }

  function normalizeRoleFromNode(node) {
    if (!node) return null;
    if (node.dataset && node.dataset.role) return node.dataset.role;
    const cls = String(node.className || '');
    if (cls.includes('justify-end')) return 'user';
    if (cls.includes('justify-start')) return 'assistant';
    return null;
  }

  function buildHistory(messagesEl) {
    if (!messagesEl) return [];
    const items = [];

    Array.from(messagesEl.children).forEach(function (child) {
      const role = normalizeRoleFromNode(child);
      if (!role) return;
      const bubble = child.firstElementChild;
      if (!bubble) return;
      const content = (bubble.textContent || '').trim();
      if (!content) return;
      items.push({ role: role, content: content });
    });

    return items.slice(-10);
  }

  function removeEmptyPlaceholder(messagesEl) {
    if (!messagesEl) return;
    const placeholder = messagesEl.querySelector('[data-chat-empty]');
    if (placeholder) placeholder.remove();
  }

  function wireChat(root) {
    if (!root || !root.matches || !root.matches('[data-chat-root]')) return;

    const form = root.querySelector('[data-chat-form]');
    const messages = root.querySelector('[data-chat-messages]');
    const typing = root.querySelector('[data-chat-typing]');
    const toggleBtn = root.querySelector('[data-chat-toggle]');
    const body = root.querySelector('[data-chat-body]');
    const fundLabel = root.querySelector('[data-chat-fund]');

    if (!form || !messages) return;

    function setFundLabel() {
      if (!fundLabel) return;
      const fund = safeLoadSelectedFund();
      fundLabel.textContent = fund ? fund.nome || fund.cnpj : '—';
    }

    setFundLabel();
    clearSuggestions(root);
    updateSuggestionsByContext(root);

    document.addEventListener('fund:selected', function () {
      setFundLabel();
      updateSuggestionsByContext(root);
    });

    document.addEventListener('simulation:done', function (e) {
      if (e && e.detail) {
        window._simulationData = e.detail;
      }
      window._simulationDone = true;
      updateSuggestionsByContext(root);
    });

    if (toggleBtn && body) {
      toggleBtn.addEventListener('click', function () {
        const collapsed = body.classList.toggle('hidden');
        toggleBtn.setAttribute('aria-label', collapsed ? 'Expandir assistente' : 'Minimizar assistente');
        toggleBtn.setAttribute('aria-expanded', String(!collapsed));
        root.setAttribute('data-collapsed', collapsed ? 'true' : 'false');
      });

      toggleBtn.setAttribute('aria-expanded', 'true');
      root.setAttribute('data-collapsed', 'false');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const input = form.querySelector('input[name="message"]');
      const sendBtn = form.querySelector('button[type="submit"]');
      const value = (input && input.value ? input.value : '').trim();
      if (!value) return;

      removeEmptyPlaceholder(messages);
      messages.appendChild(createBubble('user', value));
      messages.scrollTop = messages.scrollHeight;
      input.value = '';

      clearSuggestions(root);

      if (typing) typing.classList.remove('hidden');
      if (input) input.disabled = true;
      if (sendBtn) sendBtn.disabled = true;

      const ctx = getContext(root);
      const contexto = {};

      if (ctx.fund) {
        contexto.fundo = ctx.fund;
      }

      if (window._simulationData && window._simulationDone) {
        contexto.simulacao = {
          valor_inicial: window._simulationData.valor_inicial,
          aporte_mensal: window._simulationData.aporte_mensal,
          prazo_meses: window._simulationData.prazo_meses,
          tipo_investimento: window._simulationData.tipo_investimento,
          taxa_anual: window._simulationData.taxa_anual,
          valor_final: window._simulationData.valor_final,
          juros_acumulados: window._simulationData.juros_acumulados,
          total_contribuido: window._simulationData.total_contribuido,
        };
      }

      const payload = {
        mensagem: value,
        historico: buildHistory(messages),
        contexto: contexto,
      };

      fetch('/api/assistente/', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': getCookie('csrftoken') || '',
        },
        body: JSON.stringify(payload),
      })
        .then(function (response) {
          if (!response.ok) {
            return response
              .json()
              .catch(function () {
                return null;
              })
              .then(function (payload) {
                const msg =
                  payload && payload.error && payload.error.message
                    ? payload.error.message
                    : 'Nao foi possivel responder agora. Tente novamente.';
                throw new Error(msg);
              });
          }
          return response.json();
        })
        .then(function (data) {
          const reply = data && data.resposta ? data.resposta : 'Resposta indisponivel.';
          messages.appendChild(createBubble('assistant', reply));
        })
        .catch(function (err) {
          const msg = err && err.message ? err.message : 'Nao foi possivel responder agora. Tente novamente.';
          messages.appendChild(createBubble('assistant', msg));
        })
        .finally(function () {
          if (typing) typing.classList.add('hidden');
          messages.scrollTop = messages.scrollHeight;
          if (input) input.disabled = false;
          if (sendBtn) sendBtn.disabled = false;
          if (input) input.focus();
        });
    });
  }

  function initScrollReveal() {
    const items = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!items.length) return;
    if (typeof IntersectionObserver === 'undefined') return;

    try {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) return;
    } catch {
      // ignore
    }

    items.forEach(function (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'opacity 650ms ease, transform 650ms ease';
      el.style.willChange = 'opacity, transform';
    });

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          el.style.opacity = '1';
          el.style.transform = 'translateY(0)';
          observer.unobserve(el);
        });
      },
      { threshold: 0.12 },
    );

    items.forEach(function (el) {
      observer.observe(el);
    });
  }

  function wireMobileNav() {
    const toggleBtn = document.querySelector('[data-nav-toggle]');
    const panel = document.querySelector('[data-nav-panel]');

    if (!toggleBtn || !panel) return;

    function setOpen(isOpen) {
      panel.classList.toggle('hidden', !isOpen);
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
      toggleBtn.textContent = isOpen ? 'Fechar' : 'Menu';
    }

    toggleBtn.addEventListener('click', function () {
      const isOpen = panel.classList.contains('hidden');
      setOpen(isOpen);
    });

    panel.addEventListener('click', function (e) {
      const target = e.target;
      if (target && target.matches && target.matches('a')) {
        setOpen(false);
      }
    });
  }

  function wireAssistantSidebar() {
    const toggleBtn = document.querySelector('[data-assistant-toggle]');
    const sidebar = document.querySelector('[data-secondary-sidebar]');
    const resizer = sidebar ? sidebar.querySelector('[data-assistant-resizer]') : null;
    const mainEl = document.querySelector('main');

    if (toggleBtn) toggleBtn.classList.add('hidden');
    if (!sidebar || !resizer) return;

    const widthKey = 'assistantSidebarWidth';
    const minWidth = 260;
    const maxWidth = 520;
    const defaultWidth = 320;
    const bp = 1024;

    function isDesktop() {
      return window.innerWidth > bp;
    }

    function shiftMain(value) {
      if (!mainEl) return;
      if (isDesktop()) {
        mainEl.style.marginRight = value + 'px';
        mainEl.style.maxWidth = 'calc(100% - ' + value + 'px)';
      } else {
        mainEl.style.marginRight = '';
        mainEl.style.maxWidth = '';
      }
    }

    function clampWidth(width) {
      return Math.min(Math.max(width, minWidth), maxWidth);
    }

    function setWidth(width, persist) {
      const value = clampWidth(width);
      sidebar.style.width = value + 'px';
      shiftMain(value);
      resizer.setAttribute('aria-valuenow', String(Math.round(value)));
      if (persist) {
        try {
          localStorage.setItem(widthKey, String(value));
        } catch {}
      }
    }

    let initialWidth = defaultWidth;
    try {
      const storedWidth = Number(localStorage.getItem(widthKey));
      if (Number.isFinite(storedWidth)) {
        initialWidth = storedWidth;
      }
    } catch {}
    setWidth(initialWidth, false);

    window.addEventListener('resize', function () {
      shiftMain(parseInt(sidebar.style.width) || defaultWidth);
    });

    resizer.addEventListener('pointerdown', function (event) {
      event.preventDefault();
      document.body.classList.add('assistant-resizing');
      resizer.setPointerCapture(event.pointerId);

      function onMove(moveEvent) {
        const width = window.innerWidth - moveEvent.clientX;
        setWidth(width, true);
      }

      function onUp(upEvent) {
        document.body.classList.remove('assistant-resizing');
        resizer.releasePointerCapture(upEvent.pointerId);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      }

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });

    resizer.addEventListener('keydown', function (event) {
      const current = parseFloat(sidebar.style.width) || 320;
      const step = event.shiftKey ? 40 : 10;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setWidth(current - step, true);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setWidth(current + step, true);
      }
    });

    resizer.setAttribute('aria-valuenow', String(Math.round(parseFloat(sidebar.style.width) || 320)));
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-chat-root]').forEach(wireChat);
    initScrollReveal();
    wireMobileNav();
    wireAssistantSidebar();
  });
})();
