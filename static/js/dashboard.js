(function () {
  function $(root, selector) {
    return root.querySelector(selector);
  }

  function $all(root, selector) {
    return Array.from(root.querySelectorAll(selector));
  }

  function fetchJson(url) {
    return fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) {
        return r
          .json()
          .catch(function () { return null; })
          .then(function (payload) {
            const msg = payload && payload.detail ? payload.detail : 'Falha ao carregar dados.';
            throw new Error(msg);
          });
      }
      return r.json();
    });
  }

  function formatPct(value) {
    const pct = Math.round((value || 0) * 100);
    return pct + '%';
  }

  function parseLocaleNumber(value) {
    if (value == null) return null;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    const raw = String(value).trim();
    if (!raw) return null;

    if (raw.includes(',') && raw.includes('.')) {
      const normalized = raw.replace(/\./g, '').replace(',', '.');
      const parsed = Number(normalized);
      return Number.isFinite(parsed) ? parsed : null;
    }

    if (raw.includes(',')) {
      const parsed = Number(raw.replace(',', '.'));
      return Number.isFinite(parsed) ? parsed : null;
    }

    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function normalizeReturn12m(raw) {
    if (raw == null) return null;
    const n = parseLocaleNumber(raw);
    if (!Number.isFinite(n)) return null;

    // Alguns seeds guardam 0.1025 para 10.25% (fração). Outros podem vir como 10.25.
    if (n > -1 && n < 1) return n * 100;
    return n;
  }

  function formatReturn12m(raw) {
    const pct = normalizeReturn12m(raw);
    if (pct == null) return '—';
    return pct.toFixed(2).replace('.', ',') + '%';
  }

  function deriveRiskAndHorizon(fund) {
    const classe = String((fund && fund.classe) || '').toLowerCase();
    const subclasse = String((fund && fund.subclasse) || '').toLowerCase();
    const label = classe + ' ' + subclasse;

    if (label.includes('renda fixa') || label.includes('referenciado') || label.includes('di')) {
      return { risco: 'Baixo', prazo: 'Curto/Médio' };
    }
    if (label.includes('ações') || label.includes('acoes')) {
      return { risco: 'Alto', prazo: 'Longo' };
    }
    if (label.includes('multimerc') || label.includes('fi')) {
      return { risco: 'Médio', prazo: 'Médio/Longo' };
    }

    return { risco: '—', prazo: '—' };
  }

  function formatPercentNumber(value) {
    const n = parseLocaleNumber(value) || 0;
    return n.toFixed(2).replace('.', ',') + '%';
  }

  function formatIsoDateShort(iso) {
    if (!iso || typeof iso !== 'string') return '';
    // YYYY-MM-DD -> DD/MM
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    return parts[2] + '/' + parts[1];
  }

  function riskLabelToScore(label) {
    if (label === 'Baixo') return 3;
    if (label === 'Médio') return 6;
    if (label === 'Alto') return 9;
    return 0;
  }

  function initCharts(root) {
    const hasChartJs = typeof Chart !== 'undefined';
    const hasLightweight = typeof LightweightCharts !== 'undefined';
    if (!hasChartJs && !hasLightweight) return;

    const chartTextColor = '#e5e7eb';
    const chartMutedTextColor = '#94a3b8';
    const chartGridColor = 'rgba(148, 163, 184, 0.2)';
    const chartPalette = ['#22c55e', '#14b8a6', '#38bdf8', '#f97316', '#a855f7', '#facc15', '#e11d48'];

    const allocCanvas = $(root, '[data-chart-allocation]');
    const wealthContainer = $(root, '[data-chart-wealth]');
    const wealthEmpty = $(root, '[data-chart-wealth-empty]');
    const rrCanvas = $(root, '[data-chart-riskreturn]');
    const chartsGrid = $(root, '[data-dashboard-charts]');
    const allocationCard = allocCanvas ? allocCanvas.closest('[data-chart-allocation-card]') : null;
    const riskReturnCard = rrCanvas ? rrCanvas.closest('[data-chart-riskreturn-card]') : null;

    let allocationChart = null;
    let wealthChart = null;
    let wealthSeries = null;
    let wealthResizeObserver = null;
    let rrChart = null;
    let lastFilteredFunds = [];
    let selectedFund = null;

    function ensureAllocationChart() {
      if (!allocCanvas || !hasChartJs) return null;
      if (allocationChart) return allocationChart;

      allocationChart = new Chart(allocCanvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: [],
          datasets: [{ data: [], backgroundColor: chartPalette, borderColor: '#0b0f14', borderWidth: 2 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '65%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: chartMutedTextColor, font: { size: 11 } },
            },
            tooltip: {
              callbacks: {
                label: function (ctx) {
                  const label = ctx.label || '';
                  const value = Number(ctx.parsed || 0);
                  return label + ': ' + value.toFixed(1).replace('.', ',') + '%';
                },
              },
            },
          },
        },
      });

      return allocationChart;
    }

    function setAllocationVisibility(show) {
      if (!allocationCard || !chartsGrid || !riskReturnCard) return;
      allocationCard.style.display = show ? '' : 'none';
      if (show) {
        chartsGrid.classList.remove('allocation-hidden');
      } else {
        chartsGrid.classList.add('allocation-hidden');
      }
    }

    function ensureWealthChart() {
      if (!wealthContainer || !hasLightweight) return null;
      if (wealthChart) return wealthChart;

      wealthChart = LightweightCharts.createChart(wealthContainer, {
        layout: {
          background: { color: 'transparent' },
          textColor: chartMutedTextColor,
        },
        grid: {
          vertLines: { color: 'rgba(148, 163, 184, 0.15)' },
          horzLines: { color: 'rgba(148, 163, 184, 0.15)' },
        },
        timeScale: { borderVisible: false },
        rightPriceScale: { borderVisible: false },
        crosshair: { mode: 0 },
      });

      wealthSeries = wealthChart.addAreaSeries({
        lineColor: '#22c55e',
        topColor: 'rgba(34, 197, 94, 0.35)',
        bottomColor: 'rgba(34, 197, 94, 0.05)',
      });

      if (wealthResizeObserver) wealthResizeObserver.disconnect();
      wealthResizeObserver = new ResizeObserver(function (entries) {
        const entry = entries && entries[0];
        if (!entry) return;
        const rect = entry.contentRect;
        wealthChart.applyOptions({ width: Math.floor(rect.width), height: Math.floor(rect.height) });
      });
      wealthResizeObserver.observe(wealthContainer);

      return wealthChart;
    }

    function ensureRiskReturnChart() {
      if (!rrCanvas || !hasChartJs) return null;
      if (rrChart) return rrChart;

      rrChart = new Chart(rrCanvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: [],
          datasets: [
            {
              label: 'Risco',
              data: [],
              yAxisID: 'yRisk',
              backgroundColor: 'rgba(249, 115, 22, 0.65)',
              borderColor: '#f97316',
              borderWidth: 1,
              borderRadius: 6,
              maxBarThickness: 28,
            },
            {
              label: 'Retorno (12m, %)',
              data: [],
              yAxisID: 'yReturn',
              backgroundColor: 'rgba(34, 197, 94, 0.65)',
              borderColor: '#22c55e',
              borderWidth: 1,
              borderRadius: 6,
              maxBarThickness: 28,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: chartMutedTextColor, font: { size: 11 } },
            },
            tooltip: {
              callbacks: {
                label: function (ctx) {
                  const value = Number(ctx.parsed.y || 0);
                  if (ctx.datasetIndex === 0) return 'Risco: ' + value.toFixed(0);
                  return 'Retorno: ' + value.toFixed(2).replace('.', ',') + '%';
                },
              },
            },
          },
          scales: {
            x: { ticks: { color: chartMutedTextColor }, grid: { color: 'transparent' } },
            yRisk: {
              beginAtZero: true,
              max: 10,
              position: 'left',
              ticks: { color: chartMutedTextColor },
              grid: { color: chartGridColor },
            },
            yReturn: {
              beginAtZero: false,
              position: 'right',
              ticks: { color: chartMutedTextColor },
              grid: { drawOnChartArea: false },
            },
          },
        },
      });

      return rrChart;
    }

    function updateAllocationForFund(fund) {
      const chart = ensureAllocationChart();
      if (!chart || !fund || !fund.cnpj) {
        setAllocationVisibility(false);
        return;
      }

      fetchJson('/api/fundos/' + encodeURIComponent(fund.cnpj) + '/carteira/')
        .then(function (payload) {
          const itens = (payload && payload.itens) || [];
          const labels = [];
          const values = [];
          (itens || []).forEach(function (row) {
            const label = row.categoria || row.tipo_ativo || '—';
            let value = parseLocaleNumber(row.percentual) || 0;
            if (value > 0 && value < 1) value = value * 100;
            if (!label) return;
            if (!Number.isFinite(value) || value <= 0) return;
            labels.push(label);
            values.push(value);
          });

          if (!values.length) {
            setAllocationVisibility(false);
            chart.data.labels = [];
            chart.data.datasets[0].data = [];
            chart.update();
            return;
          }

          setAllocationVisibility(true);
          chart.data.labels = labels;
          chart.data.datasets[0].data = values;
          chart.data.datasets[0].backgroundColor = labels.map(function (_, idx) {
            return chartPalette[idx % chartPalette.length];
          });
          chart.update();
        })
        .catch(function () {
          setAllocationVisibility(false);
          chart.data.labels = [];
          chart.data.datasets[0].data = [];
          chart.update();
        });
    }

    function updateWealthForFund(fund) {
      const chart = ensureWealthChart();
      if (!chart || !fund || !fund.cnpj) {
        if (wealthSeries) wealthSeries.setData([]);
        if (wealthEmpty) wealthEmpty.style.display = '';
        return;
      }

      // Puxa um recorte recente para manter o gráfico leve.
      const now = new Date();
      const start = new Date(now);
      start.setDate(start.getDate() - 180);

      const pad2 = function (n) { return String(n).padStart(2, '0'); };
      const inicio = start.getFullYear() + '-' + pad2(start.getMonth() + 1) + '-' + pad2(start.getDate());

      fetchJson('/api/fundos/' + encodeURIComponent(fund.cnpj) + '/historico/?inicio=' + encodeURIComponent(inicio))
        .then(function (payload) {
          const series = (payload && payload.series) || [];
          const slice = series.slice(-60);
          const data = slice
            .map(function (row) {
              const n = parseLocaleNumber(row.patrimonio_liquido);
              if (!Number.isFinite(n)) return null;
              if (!row.data) return null;
              return { time: row.data, value: n };
            })
            .filter(Boolean);

          if (wealthSeries) wealthSeries.setData(data);
          if (wealthEmpty) wealthEmpty.style.display = data.length ? 'none' : '';
        })
        .catch(function () {
          if (wealthSeries) wealthSeries.setData([]);
          if (wealthEmpty) wealthEmpty.style.display = '';
        });
    }

    function updateRiskReturnFromFunds(funds) {
      const chart = ensureRiskReturnChart();
      if (!chart) return;

      const maxBars = 10;

      let items = (funds || [])
        .filter(function (f) { return f && f.nome && f.cnpj; })
        .map(function (f) {
          const ret = normalizeReturn12m(f.rentabilidade_12m);
          const derived = deriveRiskAndHorizon(f);
          const risk = riskLabelToScore(derived.risco);
          return { cnpj: f.cnpj, nome: f.nome, retorno: ret, risco: risk };
        })
        .filter(function (x) { return x.retorno != null; })

        .sort(function (a, b) { return b.retorno - a.retorno; });

      if (selectedFund && selectedFund.cnpj) {
        const already = items.some(function (x) { return x.cnpj === selectedFund.cnpj; });
        if (!already) {
          const match = (funds || []).find(function (f) { return f && f.cnpj === selectedFund.cnpj; });
          if (match) {
            const ret = normalizeReturn12m(match.rentabilidade_12m);
            if (ret != null) {
              const derived = deriveRiskAndHorizon(match);
              items.push({ cnpj: match.cnpj, nome: match.nome, retorno: ret, risco: riskLabelToScore(derived.risco) });
            }
          }
        }
      }

      items = items.slice(0, maxBars);

      chart.data.labels = items.map(function (x) {
        const name = String(x.nome);
        return name.length > 18 ? name.slice(0, 18) + '…' : name;
      });
      chart.data.datasets[0].data = items.map(function (x) { return x.risco; });
      chart.data.datasets[1].data = items.map(function (x) { return Number(x.retorno.toFixed(2)); });
      chart.update();
    }

    document.addEventListener('fund:selected', function (e) {
      const fund = e && e.detail ? e.detail : null;
      selectedFund = fund;
      updateAllocationForFund(fund);
      updateWealthForFund(fund);
      updateRiskReturnFromFunds(lastFilteredFunds);
    });

    document.addEventListener('funds:loaded', function (e) {
      const payload = e && e.detail ? e.detail : null;
      lastFilteredFunds = payload && payload.funds ? payload.funds : [];
      updateRiskReturnFromFunds(lastFilteredFunds);
    });

    document.addEventListener('funds:filtered', function (e) {
      const payload = e && e.detail ? e.detail : null;
      lastFilteredFunds = payload && payload.funds ? payload.funds : [];
      updateRiskReturnFromFunds(lastFilteredFunds);
    });
  }

  function initFunds(root) {
    const fundsRoot = $(root, '[data-funds-root]');
    if (!fundsRoot) return;

    const API_BASE = '/api/fundos/';

    function qs(params) {
      const parts = [];
      Object.keys(params || {}).forEach(function (k) {
        const v = params[k];
        if (v == null) return;
        const s = String(v).trim();
        if (!s) return;
        parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(s));
      });
      return parts.length ? '?' + parts.join('&') : '';
    }

    let funds = [];
    let loading = false;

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

    function setListMessage(message) {
      if (!listEl) return;
      listEl.innerHTML = '';
      const box = document.createElement('div');
      box.className = 'rounded-2xl border border-green-700 bg-gray-900/30 p-4 text-sm text-gray-400 backdrop-blur';
      box.textContent = message;
      listEl.appendChild(box);
    }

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

    function emitFilteredFunds(list) {
      document.dispatchEvent(new CustomEvent('funds:filtered', { detail: { funds: list || [] } }));
    }

    function renderCarteira(fund, carteiraResponse) {
      if (!fund) return;
      if (!compEl) return;

      const itens = (carteiraResponse && carteiraResponse.itens) || [];
      compEl.innerHTML = '';

      (itens || []).forEach(function (row) {
        const wrapper = document.createElement('div');
        wrapper.className = 'space-y-1';

        const head = document.createElement('div');
        head.className = 'flex items-center justify-between text-xs text-gray-400';
        const left = document.createElement('span');
        left.textContent = row.categoria || row.tipo_ativo || '—';
        const right = document.createElement('span');
        right.textContent = formatPercentNumber(row.percentual);
        head.appendChild(left);
        head.appendChild(right);

        const bar = document.createElement('div');
        bar.className = 'h-2 w-full overflow-hidden rounded-full bg-gray-800/40';
        const fill = document.createElement('div');
        fill.className = 'h-2 bg-green-600';
        fill.style.width = Math.max(0, Math.min(100, Number(row.percentual || 0))) + '%';
        bar.appendChild(fill);

        wrapper.appendChild(head);
        wrapper.appendChild(bar);
        compEl.appendChild(wrapper);
      });

      if (!itens || !itens.length) {
        const empty = document.createElement('div');
        empty.className = 'text-sm text-gray-400';
        empty.textContent = 'Sem composição disponível.';
        compEl.appendChild(empty);
      }
    }

    function setSelectedFund(fund) {
      if (!fund) return;

      try {
        localStorage.setItem('selectedFund', JSON.stringify({
          cnpj: fund.cnpj,
          nome: fund.nome,
          classe: fund.classe,
          subclasse: fund.subclasse,
          rentabilidade_12m: fund.rentabilidade_12m,
          tem_carteira: fund.tem_carteira,
        }));
      } catch {}

      if (nameEl) nameEl.textContent = fund.nome;
      if (metaEl) {
        metaEl.textContent = fund.cnpj + ' · ' + fund.classe + ' / ' + fund.subclasse;
      }

      if (returnEl) returnEl.textContent = formatReturn12m(fund.rentabilidade_12m);

      const derived = deriveRiskAndHorizon(fund);
      if (riskEl) riskEl.textContent = derived.risco;
      if (horizonEl) horizonEl.textContent = derived.prazo;

      if (compEl) {
        compEl.innerHTML = '';
        const loading = document.createElement('div');
        loading.className = 'text-sm text-gray-400';
        loading.textContent = 'Carregando composição...';
        compEl.appendChild(loading);
      }

      const maybeHasCarteira = fund.tem_carteira;
      if (maybeHasCarteira === false) {
        renderCarteira(fund, { itens: [] });
      } else {
        fetchJson(API_BASE + encodeURIComponent(fund.cnpj) + '/carteira/')
          .then(function (payload) {
            renderCarteira(fund, payload);
          })
          .catch(function () {
            renderCarteira(fund, { itens: [] });
          });
      }

      // Caso o list endpoint não tenha trazido rentabilidade_12m, buscar no detalhe.
      if (fund.rentabilidade_12m == null) {
        fetchJson(API_BASE + encodeURIComponent(fund.cnpj) + '/')
          .then(function (detail) {
            if (returnEl) returnEl.textContent = formatReturn12m(detail && detail.rentabilidade_12m);
          })
          .catch(function () { /* ignore */ });
      }

      document.dispatchEvent(new CustomEvent('fund:selected', { detail: fund }));
    }

    function renderList() {
      if (!listEl) return;
      const items = filterFunds();

      emitFilteredFunds(items);

      listEl.innerHTML = '';
      if (!items.length) {
        const empty = document.createElement('div');
        empty.className = 'rounded-2xl border border-green-700 bg-gray-900/30 p-4 text-sm text-gray-400 backdrop-blur';
        empty.textContent = 'Nenhum fundo encontrado com esses filtros.';
        listEl.appendChild(empty);
        return;
      }

      items.forEach(function (fund) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'w-full rounded-2xl border border-green-700 bg-gray-900/30 p-4 text-left transition hover:bg-gray-900/50 backdrop-blur';
        const badge = fund.tem_carteira === false
          ? '<span class="ml-2 rounded-full border border-gray-700 bg-gray-900/30 px-2 py-0.5 text-[10px] font-semibold text-gray-300">Sem composição</span>'
          : '';

        btn.innerHTML =
          '<div class="text-sm font-semibold text-white">' +
          fund.nome +
          badge +
          '</div>' +
          '<div class="mt-1 text-xs text-gray-400">' +
          fund.cnpj +
          ' · ' +
          fund.classe +
          ' / ' +
          fund.subclasse +
          '</div>';

        btn.addEventListener('click', function () {
          setSelectedFund(fund);
          $all(listEl, 'button').forEach(function (b) {
            b.classList.remove('ring-2', 'ring-green-600', 'border-green-600');
          });
          btn.classList.add('ring-2', 'ring-green-600', 'border-green-600');
        });

        listEl.appendChild(btn);
      });
    }

    function fillFiltersFromFunds() {
      fillSelect(classeSelect, uniqueSorted(funds.map(function (f) { return f.classe; })));
      refreshSubclasses();
    }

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

    function restoreSelectedFund() {
      try {
        const raw = localStorage.getItem('selectedFund');
        if (raw) {
          const saved = JSON.parse(raw);
          const match = funds.find(function (f) { return f.cnpj === saved.cnpj; });
          if (match) {
            setSelectedFund(match);
            return true;
          }
        }
      } catch {}

      return false;
    }

    function loadFunds() {
      if (loading) return;
      loading = true;
      setListMessage('Carregando fundos...');

      fetchJson(API_BASE + qs({}))
        .then(function (payload) {
          funds = (payload && payload.results) || [];
          document.dispatchEvent(new CustomEvent('funds:loaded', { detail: { funds: funds } }));
          fillFiltersFromFunds();
          renderList();
          const restored = restoreSelectedFund();

          if (!restored && funds.length) {
            setSelectedFund(funds[0]);
            const firstBtn = listEl ? listEl.querySelector('button') : null;
            if (firstBtn) {
              firstBtn.classList.add('ring-2', 'ring-green-600', 'border-green-600');
            }
          }
        })
        .catch(function (err) {
          setListMessage(err && err.message ? err.message : 'Não foi possível carregar os fundos.');
        })
        .finally(function () {
          loading = false;
        });
    }

    loadFunds();
  }

  document.addEventListener('DOMContentLoaded', function () {
    const root = document;
    initCharts(root);
    initFunds(root);
  });
})();
