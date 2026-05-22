(function () {
  function qs(root, selector) {
    return root.querySelector(selector);
  }

  function qsa(root, selector) {
    return Array.from(root.querySelectorAll(selector));
  }

  function getCheckedOption(stepEl) {
    return stepEl.querySelector('input[type="radio"]:checked');
  }

  function styleOptions(stepEl) {
    const optionLabels = qsa(stepEl, '[data-questionnaire-option]');
    optionLabels.forEach(function (label) {
      const input = label.querySelector('input[type="radio"]');
      const checked = Boolean(input && input.checked);

      label.classList.toggle('ring-2', checked);
      // Manter coerência com o tema escuro (evitar "flash" claro ao selecionar)
      label.classList.toggle('ring-green-600', checked);
      label.classList.toggle('border-green-500', checked);
      label.classList.toggle('bg-green-600/10', checked);
    });
  }

  function wireQuestionnaire(root) {
    const form = qs(root, '[data-questionnaire-form]');
    if (!form) return;

    const steps = qsa(root, '[data-questionnaire-step]');
    if (!steps.length) return;

    const prevBtn = qs(root, '[data-questionnaire-prev]');
    const nextBtn = qs(root, '[data-questionnaire-next]');
    const submitBtn = qs(root, '[data-questionnaire-submit]');
    const progressEl = qs(root, '[data-questionnaire-progress]');
    const stepCountEl = qs(root, '[data-questionnaire-step-count]');
    const stepLabelEl = qs(root, '[data-questionnaire-step-label]');
    const loadingEl = qs(root, '[data-questionnaire-loading]');

    let current = Math.max(
      0,
      steps.findIndex(function (el) {
        return !el.hasAttribute('hidden');
      }),
    );
    if (current < 0) current = 0;

    function update() {
      steps.forEach(function (step, idx) {
        if (idx === current) {
          step.removeAttribute('hidden');
          step.classList.add('transition-opacity');
          step.classList.add('duration-200');
          step.classList.add('opacity-100');
          styleOptions(step);
        } else {
          step.setAttribute('hidden', '');
        }
      });

      const total = steps.length;
      const isFirst = current === 0;
      const isLast = current === total - 1;

      if (prevBtn) prevBtn.disabled = isFirst;
      if (nextBtn) nextBtn.classList.toggle('hidden', isLast);
      if (submitBtn) submitBtn.classList.toggle('hidden', !isLast);

      if (stepCountEl) stepCountEl.textContent = total ? current + 1 + ' / ' + total : '';
      if (stepLabelEl) stepLabelEl.textContent = 'Pergunta ' + (current + 1);

      const checked = getCheckedOption(steps[current]);
      if (nextBtn) nextBtn.disabled = !checked;
      if (submitBtn) submitBtn.disabled = !checked;

      const pct = total ? Math.round(((current + 1) / total) * 100) : 0;
      if (progressEl) progressEl.style.width = pct + '%';
    }

    steps.forEach(function (step) {
      step.addEventListener('change', function (e) {
        if (e.target && e.target.matches('input[type="radio"]')) {
          styleOptions(step);
          update();
        }
      });
      // garantir estilo inicial
      styleOptions(step);
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        current = Math.max(0, current - 1);
        update();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        const checked = getCheckedOption(steps[current]);
        if (!checked) return;
        current = Math.min(steps.length - 1, current + 1);
        update();
      });
    }

    form.addEventListener('submit', function () {
      if (!loadingEl) return;
      loadingEl.classList.remove('hidden');
      loadingEl.classList.add('flex');
      loadingEl.classList.remove('pointer-events-none');
      loadingEl.classList.add('pointer-events-auto');
    });

    update();
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-questionnaire-root]').forEach(wireQuestionnaire);
  });
})();
