import Chart from 'chart.js/auto';
import { safeLoadSelectedFund } from './dashboard-helpers.js';

(function () {
  function $(root, selector) {
    return root.querySelector(selector);
  }

  function parseNumber(raw) {
    const s = String(raw || '').trim();
    if (!s) return 0;
    const normalized = s
      .replace(/\s/g, '')
      .replace(/\./g, '')
      .replace(',', '.');
    const n = Number(normalized);
    return Number.isFinite(n) ? n : 0;
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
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
    const initialSlider = $(root, '[data-slider-initial]');
    const monthlyInput = $(root, '[data-input-monthly]');
    const monthsInput = $(root, '[data-input-months]');
    const monthsSlider = $(root, '[data-slider-months]');
    const typeSelect = $(root, '[data-input-type]');

    const fundField = $(root, '[data-fund-field]');
    const fundSelect = $(root, '[data-input-fund]');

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

    function setFundFieldVisibility() {
      if (!fundField || !fundSelect || !typeSelect) return;
      const visible = typeSelect.value === 'fundos';
      if (visible) {
        fundField.classList.remove('hidden');
        fundSelect.disabled = false;
      } else {
        fundField.classList.add('hidden');
        fundSelect.disabled = true;
        fundSelect.value = '';
      }
    }

    function clearSelect(sel) {
      while (sel.firstChild) sel.removeChild(sel.firstChild);
    }

    function fillFundSelect(options) {
      if (!fundSelect) return;

      clearSelect(fundSelect);
      const empty = document.createElement('option');
      empty.value = '';
      empty.textContent = 'Sem fundo (opcional)';
      fundSelect.appendChild(empty);

      (options || []).forEach(function (f) {
        const o = document.createElement('option');
        o.value = f.cnpj;
        o.textContent = f.nome + ' · ' + f.cnpj;
        fundSelect.appendChild(o);
      });
    }

    function restoreSelectedFundPrefill() {
      if (!fundSelect) return;

      const prefill = fundSelect.getAttribute('data-prefill-fund') || '';
      if (prefill) {
        fundSelect.value = prefill;
        return;
      }

      const saved = safeLoadSelectedFund();
      if (saved && saved.cnpj) {
        fundSelect.value = saved.cnpj;
      }
    }

    function loadFunds() {
      if (!fundSelect) return;
      fetch('/api/fundos/', { credentials: 'same-origin' })
        .then(function (r) {
          if (!r.ok) throw new Error('Não foi possível carregar os fundos.');
          return r.json();
        })
        .then(function (payload) {
          fillFundSelect((payload && payload.results) || []);
          restoreSelectedFundPrefill();
        })
        .catch(function () {
          clearSelect(fundSelect);
          const opt = document.createElement('option');
          opt.value = '';
          opt.textContent = 'Não foi possível carregar fundos';
          fundSelect.appendChild(opt);
        });
    }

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

    function syncInitial(from) {
      if (!initialInput || !initialSlider) return;
      const min = Number(initialSlider.min || 0);
      const max = Number(initialSlider.max || 100000);

      if (from === 'slider') {
        initialInput.value = String(initialSlider.value);
        return;
      }

      const n = clamp(parseNumber(initialInput.value), min, max);
      initialSlider.value = String(Math.round(n));
      if (String(n) !== initialInput.value) initialInput.value = String(n);
    }

    function syncMonths(from) {
      if (!monthsInput || !monthsSlider) return;
      const min = Number(monthsSlider.min || 1);
      const max = Number(monthsSlider.max || 600);

      if (from === 'slider') {
        monthsInput.value = String(monthsSlider.value);
        return;
      }

      const n = clamp(parseNumber(monthsInput.value), min, max);
      monthsSlider.value = String(Math.round(n));
      if (String(n) !== monthsInput.value) monthsInput.value = String(n);
    }

    if (initialSlider) {
      initialSlider.addEventListener('input', function () {
        syncInitial('slider');
      });
    }

    if (initialInput) {
      initialInput.addEventListener('change', function () {
        syncInitial('input');
      });
    }

    if (monthsSlider) {
      monthsSlider.addEventListener('input', function () {
        syncMonths('slider');
      });
    }

    if (monthsInput) {
      monthsInput.addEventListener('change', function () {
        syncMonths('input');
      });
    }

    if (typeSelect) {
      typeSelect.addEventListener('change', function () {
        setFundFieldVisibility();
      });
    }

    function computeSeries() {
      const initial = Math.max(0, parseNumber(initialInput ? initialInput.value : 0));
      const monthly = Math.max(0, parseNumber(monthlyInput ? monthlyInput.value : 0));
      const months = Math.max(1, Math.floor(parseNumber(monthsInput ? monthsInput.value : 12)));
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
      const months = parseNumber(monthsInput ? monthsInput.value : 0);

      if (initial < 0 || monthly < 0) {
        showError('Valores não podem ser negativos.');
        return;
      }
      if (!months || months < 1) {
        showError('Informe um prazo válido (em meses).');
        return;
      }

      const series = computeSeries();
      renderChart(series);
      setResults(series);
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
        const months = Math.max(1, Math.floor(parseNumber(monthsInput ? monthsInput.value : 12)));

        if (initialInput) initialInput.value = initial.toFixed(2);
        if (monthlyInput) monthlyInput.value = monthly.toFixed(2);
        if (monthsInput) monthsInput.value = String(months);
      });
    }

    // Sync inicial
    syncInitial('input');
    syncMonths('input');

    setFundFieldVisibility();
    loadFunds();
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-sim-root]').forEach(initSimulator);
  });
})();
