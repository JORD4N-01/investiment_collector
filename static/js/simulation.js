import Chart from 'chart.js/auto';

(function () {
  function $(root, selector) {
    return root.querySelector(selector);
  }

  function parseNumber(raw) {
    const s = String(raw || '').trim();
    if (!s) return 0;
    const normalized = s.replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
    const n = Number(normalized);
    return Number.isFinite(n) ? n : 0;
  }

  function formatBRL(value) {
    try {
      return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
    } catch {
      return 'R$ ' + (value || 0).toFixed(2);
    }
  }

  function initSimulator(root) {
    if (!root) return;

    const form = $(root, '[data-sim-form]');
    const simulateBtn = $(root, '[data-simulate-btn]');
    const saveBtn = $(root, '[data-save-btn]');

    const initialInput = $(root, '[data-input-initial]');
    const monthlyInput = $(root, '[data-input-monthly]');
    const yearsInput = $(root, '[data-input-years]');
    const monthsRemainderInput = $(root, '[data-input-months-remainder]');
    const hiddenMonths = $(root, '[data-hidden-months]');
    const typeSelect = $(root, '[data-input-type]');

    const annualRateHidden = $(root, '[data-hidden-annual-rate]');
    const finalHidden = $(root, '[data-hidden-final]');

    const errEl = $(root, '[data-sim-error]');

    const finalEl = $(root, '[data-result-final]');
    const interestEl = $(root, '[data-result-interest]');
    const contribEl = $(root, '[data-result-contrib]');
    const rateEl = $(root, '[data-result-rate]');

    const canvas = $(root, '[data-chart-simulation]');
    let chart = null;

    const rateByType = {
      renda_fixa: 0.08,
      fundos: 0.1,
      acoes: 0.14,
    };

    function showError(message) {
      if (!errEl) return;
      if (!message) {
        errEl.classList.add('hidden');
        errEl.textContent = '';
        return;
      }
      errEl.classList.remove('hidden');
      errEl.textContent = message;
    }

    function getTotalMonths() {
      const years = Math.max(0, Math.floor(parseNumber(yearsInput ? yearsInput.value : 0)));
      const months = Math.max(0, Math.floor(parseNumber(monthsRemainderInput ? monthsRemainderInput.value : 0)));
      return Math.max(1, years * 12 + months);
    }

    function computeSeries() {
      const initial = Math.max(0, parseNumber(initialInput ? initialInput.value : 0));
      const monthly = Math.max(0, parseNumber(monthlyInput ? monthlyInput.value : 0));
      const months = getTotalMonths();
      const type = (typeSelect && typeSelect.value) || 'renda_fixa';

      const annualRate = rateByType[type] != null ? rateByType[type] : 0.08;
      const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;

      const labels = ['M0'];
      const values = [initial];
      let value = initial;

      for (let m = 1; m <= months; m += 1) {
        value = value * (1 + monthlyRate) + monthly;
        labels.push('M' + m);
        values.push(Number(value.toFixed(2)));
      }

      const contrib = initial + monthly * months;
      const final = values[values.length - 1] || 0;
      const interest = final - contrib;

      return {
        type,
        annualRate,
        labels,
        values,
        contrib,
        final,
        interest,
      };
    }

    function renderChart(series) {
      if (!canvas || typeof Chart === 'undefined') return;

      if (chart) {
        chart.data.labels = series.labels;
        chart.data.datasets[0].data = series.values;
        chart.update();
        return;
      }

      chart = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
          labels: series.labels,
          datasets: [
            {
              label: 'Evolução',
              data: series.values,
              tension: 0.3,
              fill: false,
            },
          ],
        },
        options: {
          responsive: true,
          plugins: {
            legend: { display: false },
          },
          scales: {
            y: { beginAtZero: false },
          },
        },
      });
    }

    function setResults(series) {
      if (finalEl) finalEl.textContent = formatBRL(series.final);
      if (interestEl) interestEl.textContent = formatBRL(series.interest);
      if (contribEl) contribEl.textContent = formatBRL(series.contrib);
      if (rateEl) rateEl.textContent = (series.annualRate * 100).toFixed(2).replace('.', ',') + '% a.a.';

      if (annualRateHidden) annualRateHidden.value = (series.annualRate * 100).toFixed(2);
      if (finalHidden) finalHidden.value = Number(series.final).toFixed(2);

      if (saveBtn) saveBtn.disabled = false;
    }

    function simulate() {
      showError('');

      const initial = parseNumber(initialInput ? initialInput.value : 0);
      const monthly = parseNumber(monthlyInput ? monthlyInput.value : 0);
      const months = getTotalMonths();

      if (initial < 0 || monthly < 0) {
        showError('Valores não podem ser negativos.');
        return;
      }
      if (months < 1) {
        showError('Informe um prazo válido.');
        return;
      }

      const series = computeSeries();
      renderChart(series);
      setResults(series);

      const simulationData = {
        valor_inicial: Math.max(0, parseNumber(initialInput ? initialInput.value : 0)),
        aporte_mensal: Math.max(0, parseNumber(monthlyInput ? monthlyInput.value : 0)),
        prazo_meses: getTotalMonths(),
        tipo_investimento: (typeSelect && typeSelect.value) || 'renda_fixa',
        taxa_anual: series.annualRate,
        valor_final: series.final,
        juros_acumulados: series.interest,
        total_contribuido: series.contrib,
      };

      window._simulationData = simulationData;
      window._simulationDone = true;

      document.dispatchEvent(new CustomEvent('simulation:done', { detail: simulationData }));
    }

    if (simulateBtn) {
      simulateBtn.addEventListener('click', function () {
        simulate();
      });
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        if (saveBtn && saveBtn.disabled) {
          e.preventDefault();
          showError('Clique em “Simular” antes de salvar.');
          return;
        }

        if (!annualRateHidden || !annualRateHidden.value || !finalHidden || !finalHidden.value) {
          // Segurança: calcula de novo se o usuário tentou salvar direto.
          simulate();
          if (!annualRateHidden.value || !finalHidden.value) {
            e.preventDefault();
            showError('Não foi possível calcular a simulação.');
            return;
          }
        }

        // Normaliza inputs para o backend (DecimalField)
        const initial = Math.max(0, parseNumber(initialInput ? initialInput.value : 0));
        const monthly = Math.max(0, parseNumber(monthlyInput ? monthlyInput.value : 0));
        const months = getTotalMonths();

        if (initialInput) initialInput.value = initial.toFixed(2);
        if (monthlyInput) monthlyInput.value = monthly.toFixed(2);
        if (hiddenMonths) hiddenMonths.value = String(months);
      });
    }
  }

  function clearChatContext() {
    try {
      localStorage.removeItem('selectedFund');
      localStorage.removeItem('assistantSidebarWidth');
    } catch {}

    window._simulationData = null;
    window._simulationDone = false;
    window.fundoAtual = null;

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

    fetch('/chat/reset/', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': getCookie('csrftoken') || '',
      },
      body: JSON.stringify({}),
    }).catch(function () {});
  }

  document.addEventListener('DOMContentLoaded', function () {
    clearChatContext();
    document.querySelectorAll('[data-sim-root]').forEach(initSimulator);
  });
})();
