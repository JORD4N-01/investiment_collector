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

  function getHardcodedReply(userText) {
    const text = (userText || '').toLowerCase();

    if (text.includes('seguro') || text.includes('segurança') || text.includes('risco')) {
      return 'Para mais segurança, priorize reserva e diversificação (ex.: renda fixa) e defina um prazo.';
    }
    if (text.includes('prazo') || text.includes('tempo')) {
      return 'Prazo curto tende a pedir mais conservadorismo; prazo longo permite maior oscilação com disciplina.';
    }
    if (text.includes('simul') || text.includes('simulação')) {
      return 'Você pode testar a simulação fictícia na tela de Simulação para comparar cenários.';
    }

    return 'Entendi. No MVP eu respondo com mensagens fixas, mas já dá para validar o fluxo e a interface.';
  }

  function wireChat(root) {
    const form = root.querySelector('[data-chat-form]');
    const messages = root.querySelector('[data-chat-messages]');
    if (!form || !messages) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const input = form.querySelector('input[name="message"]');
      const value = (input && input.value ? input.value : '').trim();
      if (!value) return;

      messages.appendChild(createBubble('user', value));
      input.value = '';

      const reply = getHardcodedReply(value);
      messages.appendChild(createBubble('assistant', reply));

      messages.scrollTop = messages.scrollHeight;
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('aside').forEach(wireChat);
  });
})();
