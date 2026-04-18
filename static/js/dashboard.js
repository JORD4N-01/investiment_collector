(function () {
  function $(root, selector) {
    return root.querySelector(selector);
  }

  function $all(root, selector) {
    return Array.from(root.querySelectorAll(selector));
  }

  function safeJsonFromScriptTag(id) {
    const el = document.getElementById(id);
    if (!el) return null;
    try {
      return JSON.parse(el.textContent || 'null');
    } catch {
      return null;
    }
  }

  function formatPct(value) {
    const pct = Math.round((value || 0) * 100);
    return pct + '%';
  }

  function formatPercentNumber(value) {
    const n = Number(value || 0);
    return n.toFixed(2).replace('.', ',') + '%';
  }

  function initCharts(root) {
    const data = safeJsonFromScriptTag('dashboard-data');
    if (!data || typeof Chart === 'undefined') return;

    const allocCanvas = $(root, '[data-chart-allocation]');
    const wealthCanvas = $(root, '[data-chart-wealth]');
    const rrCanvas = $(root, '[data-chart-riskreturn]');
    const horizonSelect = $(root, '[data-dashboard-horizon]');

    const allocation = data.allocation || {};
    const wealth = data.wealth || { labels: [], values: [] };
    const riskReturn = data.risk_return || { labels: [], risk: [], return: [] };

    let wealthChart = null;

    if (allocCanvas) {
      new Chart(allocCanvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: Object.keys(allocation),
          datasets: [{ data: Object.values(allocation) }],
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position: 'bottom' },
          },
        },
      });
    }

    function buildWealthSeries(targetMonths) {
      const baseLabels = wealth.labels || [];
      const baseValues = wealth.values || [];
      if (!baseValues.length) return { labels: [], values: [] };

      const months = Math.max(2, Number(targetMonths || 12));
      const labels = [];
      const values = [];

      for (let i = 0; i < months; i += 1) {
        const label = baseLabels[i % baseLabels.length] + (months > baseLabels.length ? ' +' + Math.floor(i / baseLabels.length) : '');
        labels.push(label);

        const last = values.length ? values[values.length - 1] : baseValues[0];
        const base = baseValues[i % baseValues.length];
        const drift = (base - baseValues[0]) / Math.max(1, baseLabels.length - 1);
        const next = Math.max(0, last + drift);
        values.push(Number(next.toFixed(2)));
      }

      return { labels, values };
    }

    function renderWealth(months) {
      const series = buildWealthSeries(months);
      if (!wealthCanvas) return;

      if (wealthChart) {
        wealthChart.data.labels = series.labels;
        wealthChart.data.datasets[0].data = series.values;
        wealthChart.update();
        return;
      }

      wealthChart = new Chart(wealthCanvas.getContext('2d'), {
        type: 'line',
        data: {
          labels: series.labels,
          datasets: [
            {
              label: 'Patrimônio (mock)',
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

    if (wealthCanvas) {
      renderWealth(horizonSelect ? horizonSelect.value : 12);
    }

    if (horizonSelect) {
      horizonSelect.addEventListener('change', function () {
        renderWealth(horizonSelect.value);
      });
    }

    if (rrCanvas) {
      new Chart(rrCanvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: riskReturn.labels || [],
          datasets: [
            { label: 'Risco', data: riskReturn.risk || [] },
            { label: 'Retorno', data: riskReturn.return || [] },
          ],
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position: 'bottom' },
          },
          scales: {
            y: { beginAtZero: true, max: 10 },
          },
        },
      });
    }
  }

  function initFunds(root) {
    const fundsRoot = $(root, '[data-funds-root]');
    if (!fundsRoot) return;

    const funds = (window.MockData && window.MockData.funds) || [];

    const searchInput = $(fundsRoot, '[data-funds-search]');
    const classeSelect = $(fundsRoot, '[data-funds-classe]');
    const subclasseSelect = $(fundsRoot, '[data-funds-subclasse]');
    const listEl = $(fundsRoot, '[data-funds-list]');

    const nameEl = $(fundsRoot, '[data-fund-name]');
    const metaEl = $(fundsRoot, '[data-fund-meta]');
    const compEl = $(fundsRoot, '[data-fund-composition]');

    const returnEl = $(fundsRoot, '[data-fund-return]');
    const riskEl = $(fundsRoot, '[data-fund-risk]');
    const horizonEl = $(fundsRoot, '[data-fund-horizon]');

    function uniqueSorted(values) {
      return Array.from(new Set(values.filter(Boolean))).sort();
    }

    function fillSelect(select, options) {
      if (!select) return;
      const keepFirst = select.querySelector('option[value=""]');
      select.innerHTML = '';
      if (keepFirst) select.appendChild(keepFirst);

      options.forEach(function (opt) {
        const o = document.createElement('option');
        o.value = opt;
        o.textContent = opt;
        select.appendChild(o);
      });
    }

    function currentFilters() {
      return {
        q: (searchInput && searchInput.value ? searchInput.value : '').trim().toLowerCase(),
        classe: (classeSelect && classeSelect.value) || '',
        subclasse: (subclasseSelect && subclasseSelect.value) || '',
      };
    }

    function filterFunds() {
      const f = currentFilters();
      return funds.filter(function (item) {
        if (f.classe && item.classe !== f.classe) return false;
        if (f.subclasse && item.subclasse !== f.subclasse) return false;
        if (f.q) {
          const hay = (item.nome + ' ' + item.cnpj + ' ' + item.classe + ' ' + item.subclasse).toLowerCase();
          if (!hay.includes(f.q)) return false;
        }
        return true;
      });
    }

    function setSelectedFund(fund) {
      if (!fund) return;

      try {
        localStorage.setItem('selectedFund', JSON.stringify({
          cnpj: fund.cnpj,
          nome: fund.nome,
          classe: fund.classe,
          subclasse: fund.subclasse,
        }));
      } catch {}

      if (nameEl) nameEl.textContent = fund.nome;
      if (metaEl) {
        metaEl.textContent = fund.cnpj + ' · ' + fund.classe + ' / ' + fund.subclasse;
      }

      if (returnEl) returnEl.textContent = formatPct(fund.retorno12m);
      if (riskEl) riskEl.textContent = fund.risco || '—';
      if (horizonEl) horizonEl.textContent = fund.prazo || '—';

      if (compEl) {
        compEl.innerHTML = '';
        (fund.carteira || []).forEach(function (row) {
          const wrapper = document.createElement('div');
          wrapper.className = 'space-y-1';

          const head = document.createElement('div');
          head.className = 'flex items-center justify-between text-xs text-slate-600';
          const left = document.createElement('span');
          left.textContent = row.categoria;
          const right = document.createElement('span');
          right.textContent = formatPercentNumber(row.percentual);
          head.appendChild(left);
          head.appendChild(right);

          const bar = document.createElement('div');
          bar.className = 'h-2 w-full overflow-hidden rounded-full bg-slate-100';
          const fill = document.createElement('div');
          fill.className = 'h-2 bg-blue-600';
          fill.style.width = Math.max(0, Math.min(100, Number(row.percentual || 0))) + '%';
          bar.appendChild(fill);

          wrapper.appendChild(head);
          wrapper.appendChild(bar);
          compEl.appendChild(wrapper);
        });

        if (!(fund.carteira || []).length) {
          const empty = document.createElement('div');
          empty.className = 'text-sm text-slate-500';
          empty.textContent = 'Sem composição disponível no mock.';
          compEl.appendChild(empty);
        }
      }

      document.dispatchEvent(new CustomEvent('fund:selected', { detail: fund }));
    }

    function renderList() {
      if (!listEl) return;
      const items = filterFunds();

      listEl.innerHTML = '';
      if (!items.length) {
        const empty = document.createElement('div');
        empty.className = 'rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600';
        empty.textContent = 'Nenhum fundo encontrado com esses filtros.';
        listEl.appendChild(empty);
        return;
      }

      items.forEach(function (fund) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'w-full rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:bg-slate-50';
        btn.innerHTML =
          '<div class="text-sm font-semibold text-slate-900">' +
          fund.nome +
          '</div>' +
          '<div class="mt-1 text-xs text-slate-500">' +
          fund.cnpj +
          ' · ' +
          fund.classe +
          ' / ' +
          fund.subclasse +
          '</div>';

        btn.addEventListener('click', function () {
          setSelectedFund(fund);
          $all(listEl, 'button').forEach(function (b) {
            b.classList.remove('ring-2', 'ring-blue-600', 'border-blue-200');
          });
          btn.classList.add('ring-2', 'ring-blue-600', 'border-blue-200');
        });

        listEl.appendChild(btn);
      });
    }

    // Preenche filtros iniciais
    fillSelect(classeSelect, uniqueSorted(funds.map(function (f) { return f.classe; })));

    function refreshSubclasses() {
      const classe = (classeSelect && classeSelect.value) || '';
      const subs = funds
        .filter(function (f) { return !classe || f.classe === classe; })
        .map(function (f) { return f.subclasse; });
      fillSelect(subclasseSelect, uniqueSorted(subs));
    }

    if (classeSelect) {
      classeSelect.addEventListener('change', function () {
        refreshSubclasses();
        renderList();
      });
    }

    if (subclasseSelect) {
      subclasseSelect.addEventListener('change', renderList);
    }

    if (searchInput) {
      searchInput.addEventListener('input', renderList);
    }

    refreshSubclasses();
    renderList();

    // Restaura fundo selecionado
    try {
      const raw = localStorage.getItem('selectedFund');
      if (raw) {
        const saved = JSON.parse(raw);
        const match = funds.find(function (f) { return f.cnpj === saved.cnpj; });
        if (match) setSelectedFund(match);
      }
    } catch {}
  }

  document.addEventListener('DOMContentLoaded', function () {
    const root = document;
    initCharts(root);
    initFunds(root);
  });
})();
