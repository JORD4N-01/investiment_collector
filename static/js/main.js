(function () {
  function createBubble(role, text) {
    const wrapper = document.createElement('div');
    const bubble = document.createElement('div');

    if (role === 'user') {
      wrapper.className = 'mb-3 flex justify-end';
      bubble.className =
        'max-w-[85%] rounded-2xl bg-blue-600 px-4 py-2 text-sm text-white';
    } else {
      wrapper.className = 'mb-3 flex justify-start';
      bubble.className =
        'max-w-[85%] rounded-2xl bg-slate-100 px-4 py-2 text-sm text-slate-800';
    }

    bubble.textContent = text;
    wrapper.appendChild(bubble);
    return wrapper;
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
        `Você pode testar a simulação educativa no simulador para comparar cenários. ` +
        `Depois, veja o histórico para revisar parâmetros.` +
        fundLine
      );
    }
    if (text.includes('carteira') || text.includes('composição') || text.includes('composicao')) {
      return (
        `A composição mostra em que o fundo investe (ex.: títulos públicos, crédito privado, caixa). ` +
        `No dashboard você vê isso em percentuais (mock).` +
        fundLine
      );
    }

    return (
      `Entendi. No MVP eu respondo com mensagens fixas para validar a interface. ` +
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

        const container = root.closest('[data-assistant-sidebar]') || root.parentElement;
        if (collapsed) {
          root.style.height = 'auto';
          if (container) container.style.height = 'auto';
        } else {
          root.style.height = '';
          if (container) container.style.height = '';
        }
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const input = form.querySelector('input[name="message"]');
      const value = (input && input.value ? input.value : '').trim();
      if (!value) return;

      messages.appendChild(createBubble('user', value));
      input.value = '';

      if (typing) typing.classList.remove('hidden');

      const ctx = getContext(root);
      const reply = getHardcodedReply(value, ctx);

      window.setTimeout(function () {
        if (typing) typing.classList.add('hidden');
        messages.appendChild(createBubble('assistant', reply));
        messages.scrollTop = messages.scrollHeight;
      }, 650);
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

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-chat-root]').forEach(wireChat);
    initScrollReveal();
  });
})();
