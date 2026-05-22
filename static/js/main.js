(function () {
  function createBubble(role, text) {
    const wrapper = document.createElement('div');
    const bubble = document.createElement('div');

    if (role === 'user') {
      wrapper.className = 'mb-3 flex justify-end';
      bubble.className =
        'max-w-[85%] rounded-2xl bg-green-600 px-4 py-2 text-sm text-white';
    } else {
      wrapper.className = 'mb-3 flex justify-start';
      bubble.className =
        'max-w-[85%] rounded-2xl bg-gray-800 px-4 py-2 text-sm text-white';
    }

    wrapper.dataset.role = role;
    bubble.textContent = text;
    wrapper.appendChild(bubble);
    return wrapper;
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

  function getHardcodedReply(userText, ctx) {
    const text = (userText || '').toLowerCase();
    const profileLabel = (ctx && ctx.profileLabel) || 'Moderado';
    const fund = ctx && ctx.fund;
    const fundLine = fund
      ? ` Considerando o fundo selecionado (${fund.nome || fund.cnpj} · ${fund.classe}/${fund.subclasse}), eu posso explicar risco, prazo e composição.`
      : '';

    if (text.includes('cdi')) {
      return (
        `CDI é uma taxa de referência muito usada em renda fixa (explicação educativa). ` +
        `Para o perfil ${profileLabel}, é comum começar entendendo CDI, liquidez e risco.` +
        fundLine
      );
    }

    if (text.includes('ipca') || text.includes('inflação') || text.includes('inflacao')) {
      return (
        `IPCA é um índice de inflação. Alguns investimentos buscam render acima do IPCA (explicação educativa). ` +
        `No perfil ${profileLabel}, o ponto central é alinhar inflação, prazo e tolerância a oscilações.` +
        fundLine
      );
    }

    if (text.includes('seguro') || text.includes('segurança') || text.includes('risco')) {
      return (
        `Para mais segurança, priorize reserva, diversificação e prazo compatível (ex.: renda fixa). ` +
        `Isso costuma combinar com o perfil ${profileLabel}.` +
        fundLine
      );
    }
    if (text.includes('prazo') || text.includes('tempo')) {
      return (
        `Prazo curto tende a pedir mais conservadorismo; prazo longo permite maior oscilação com disciplina. ` +
        `Para o perfil ${profileLabel}, ajuste aportes e horizonte antes de escolher produtos.` +
        fundLine
      );
    }
    if (text.includes('simul') || text.includes('simulação')) {
      return (
        `Você pode testar a simulação no simulador para comparar cenários. ` +
        `Depois, veja o histórico para revisar parâmetros.` +
        fundLine
      );
    }
    if (text.includes('carteira') || text.includes('composição') || text.includes('composicao')) {
      return (
      `A composição mostra em que o fundo investe (ex.: títulos públicos, crédito privado, caixa). ` +
      `No dashboard você vê isso em percentuais.` +
      fundLine
      );
    }

    return (
      `Entendi. Neste protótipo eu respondo com mensagens fixas para validar a interface. ` +
      `Seu perfil atual é ${profileLabel}.` +
      fundLine
    );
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

    document.addEventListener('fund:selected', function () {
      setFundLabel();
    });

    if (toggleBtn && body) {
      toggleBtn.addEventListener('click', function () {
        const collapsed = body.classList.toggle('hidden');
        toggleBtn.textContent = collapsed ? 'Expandir' : 'Colapsar';

        toggleBtn.setAttribute('aria-expanded', String(!collapsed));
        root.setAttribute('data-collapsed', collapsed ? 'true' : 'false');
      });

      // estado inicial acessível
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

      if (typing) typing.classList.remove('hidden');
      if (input) input.disabled = true;
      if (sendBtn) sendBtn.disabled = true;

      const ctx = getContext(root);
      const payload = {
        mensagem: value,
        historico: buildHistory(messages),
        contexto: ctx.fund ? { fundo: ctx.fund } : {},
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
              .catch(function () { return null; })
              .then(function (payload) {
                const msg = payload && payload.error && payload.error.message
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
          const msg = err && err.message
            ? err.message
            : 'Nao foi possivel responder agora. Tente novamente.';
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
      { threshold: 0.12 }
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
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-chat-root]').forEach(wireChat);
    initScrollReveal();
    wireMobileNav();
    wireAssistantSidebar();
  });
})();
