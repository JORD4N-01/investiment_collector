import Chart from 'chart.js/auto';
import * as LightweightCharts from 'lightweight-charts';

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
    return n;
  }

  function formatReturn12m(raw) {
    const pct = normalizeReturn12m(raw);
    if (pct == null) return '—';
    return pct.toFixed(1).replace('.', ',') + '%';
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

  function formatIsoDateLong(iso) {
    if (!iso || typeof iso !== 'string') return '';
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    return parts[2] + '/' + parts[1] + '/' + parts[0];
  }

  function formatSignedPercent(value, decimals) {
    if (value == null) return '—';
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    const sign = n > 0 ? '+' : '';
    const digits = typeof decimals === 'number' ? decimals : 2;
    return sign + n.toFixed(digits).replace('.', ',') + '%';
  }

  function formatCota(value) {
    if (value == null) return '—';
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    return 'R$ ' + n.toFixed(4).replace('.', ',');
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
    const chartPalette = ['#2ecc8a', '#c9a84c', '#4a9eff', '#e05c5c'];
    const outrosColor = '#6b8078';
    const volatilityColors = {
      'Baixa': '#2ecc8a',
      'Média': '#c9a84c',
      'Alta': '#e05c5c',
      'Indisponível': '#6b8078',
    };

    const allocCanvas = $(root, '[data-chart-allocation]');
    const allocationShell = $(root, '[data-chart-allocation-shell]');
    const allocationEmpty = $(root, '[data-chart-allocation-empty]');
    const allocationLoading = $(root, '[data-chart-allocation-loading]');
    const wealthShell = $(root, '[data-chart-wealth-shell]');
    const wealthContainer = $(root, '[data-chart-wealth]');
    const wealthEmpty = $(root, '[data-chart-wealth-empty]');
    const wealthLoading = $(root, '[data-chart-wealth-loading]');
    const wealthBadge = $(root, '[data-chart-wealth-badge]');
    const wealthTooltip = $(root, '[data-chart-wealth-tooltip]');
    const rrCanvas = $(root, '[data-chart-riskreturn]');
    const riskReturnShell = $(root, '[data-chart-riskreturn-shell]');
    const riskReturnEmpty = $(root, '[data-chart-riskreturn-empty]');
    const riskReturnLoading = $(root, '[data-chart-riskreturn-loading]');
    const chartsGrid = $(root, '[data-dashboard-charts]');
    const allocationCard = allocCanvas ? allocCanvas.closest('[data-chart-allocation-card]') : null;
    const riskReturnCard = rrCanvas ? rrCanvas.closest('[data-chart-riskreturn-card]') : null;

    let allocationChart = null;
    let wealthChart = null;
    let wealthSeries = null;
    let wealthResizeObserver = null;
    let wealthTooltipBound = false;
    let rrChart = null;
    let rrItems = [];
    let lastFilteredFunds = [];
    let selectedFund = null;

    function setShellLoading(shell, loading) {
      if (!shell) return;
      shell.classList.toggle('is-loading', Boolean(loading));
    }

    function setShellEmpty(shell, empty) {
      if (!shell) return;
      shell.classList.toggle('is-empty', Boolean(empty));
    }

    function setWealthBadge(variacao, periodo) {
      if (!wealthBadge) return;
      if (variacao == null || !Number.isFinite(Number(variacao))) {
        wealthBadge.hidden = true;
        wealthBadge.textContent = '';
        wealthBadge.classList.remove('is-positive', 'is-negative');
        return;
      }
      const signed = formatSignedPercent(variacao, 2);
      wealthBadge.textContent = periodo ? signed + ' no periodo ' + periodo : signed + ' no periodo';
      wealthBadge.hidden = false;
      wealthBadge.classList.toggle('is-positive', variacao >= 0);
      wealthBadge.classList.toggle('is-negative', variacao < 0);
    }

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
                  return label + ': ' + value.toFixed(2).replace('.', ',') + '%';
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
        lineColor: '#2ecc8a',
        topColor: 'rgba(46, 204, 138, 0.35)',
        bottomColor: 'rgba(46, 204, 138, 0.05)',
      });

      if (wealthResizeObserver) wealthResizeObserver.disconnect();
      wealthResizeObserver = new ResizeObserver(function (entries) {
        const entry = entries && entries[0];
        if (!entry) return;
        const rect = entry.contentRect;
        wealthChart.applyOptions({ width: Math.floor(rect.width), height: Math.floor(rect.height) });
      });
      wealthResizeObserver.observe(wealthContainer);

      if (!wealthTooltipBound && wealthTooltip && wealthShell) {
        wealthTooltipBound = true;
        wealthChart.subscribeCrosshairMove(function (param) {
          if (!param || !param.time || !param.point || !wealthSeries) {
            wealthShell.classList.remove('has-tooltip');
            return;
          }

          const data = param.seriesData.get(wealthSeries);
          if (!data) {
            wealthShell.classList.remove('has-tooltip');
            return;
          }

          const dateLabel = formatIsoDateLong(data.date || '');
          const cotaLabel = formatCota(data.cota);
          const variacaoBase = Number.isFinite(data.normalizado) ? data.normalizado - 100 : null;
          const variacaoLabel = formatSignedPercent(variacaoBase, 2);

          wealthTooltip.innerHTML =
            '<div><strong>Data:</strong> ' + dateLabel + '</div>' +
            '<div><strong>Cota:</strong> ' + cotaLabel + '</div>' +
            '<div><strong>Variação desde início:</strong> ' + variacaoLabel + '</div>';

          const shellRect = wealthShell.getBoundingClientRect();
          wealthShell.classList.add('has-tooltip');
          const tooltipRect = wealthTooltip.getBoundingClientRect();
          const padding = 12;

          let left = param.point.x + padding;
          let top = param.point.y + padding;

          if (left + tooltipRect.width > shellRect.width) {
            left = param.point.x - tooltipRect.width - padding;
          }
          if (top + tooltipRect.height > shellRect.height) {
            top = param.point.y - tooltipRect.height - padding;
          }

          wealthTooltip.style.left = Math.max(padding, left) + 'px';
          wealthTooltip.style.top = Math.max(padding, top) + 'px';
        });
      }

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
              label: 'Rentabilidade 12m',
              data: [],
              backgroundColor: [],
              borderColor: 'transparent',
              borderWidth: 1,
              borderRadius: 6,
              maxBarThickness: 28,
            },
          ],
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                title: function (items) {
                  if (!items || !items.length) return '';
                  const idx = items[0].dataIndex;
                  return rrItems[idx] ? rrItems[idx].nome : '';
                },
                label: function (ctx) {
                  const idx = ctx.dataIndex;
                  const item = rrItems[idx];
                  if (!item) return '';
                  const retorno = formatSignedPercent(item.retorno, 1);
                  return ['Retorno 12m: ' + retorno, 'Volatilidade: ' + item.volatilidade];
                },
              },
            },
          },
          scales: {
            x: {
              title: { display: true, text: 'Rentabilidade 12 meses (%)', color: chartMutedTextColor },
              ticks: { color: chartMutedTextColor },
              grid: { color: chartGridColor },
            },
            y: {
              ticks: { color: chartMutedTextColor },
              grid: { color: 'transparent' },
            },
          },
        },
      });

      return rrChart;
    }

    function updateAllocationForFund(fund) {
      const chart = ensureAllocationChart();
      if (!chart) return;

      if (!fund || !fund.cnpj) {
        setAllocationVisibility(true);
        setShellLoading(allocationShell, false);
        setShellEmpty(allocationShell, true);
        chart.data.labels = [];
        chart.data.datasets[0].data = [];
        chart.update();
        return;
      }

      setAllocationVisibility(true);
      setShellLoading(allocationShell, true);
      setShellEmpty(allocationShell, false);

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
            setShellLoading(allocationShell, false);
            setShellEmpty(allocationShell, false);
            setAllocationVisibility(false);
            chart.data.labels = [];
            chart.data.datasets[0].data = [];
            chart.update();
            return;
          }

          setShellLoading(allocationShell, false);
          setShellEmpty(allocationShell, false);
          setAllocationVisibility(true);
          chart.data.labels = labels;
          chart.data.datasets[0].data = values;
          chart.data.datasets[0].backgroundColor = labels.map(function (label, idx) {
            if (String(label).toLowerCase() === 'outros') return outrosColor;
            return chartPalette[idx % chartPalette.length];
          });
          chart.update();
        })
        .catch(function () {
          setShellLoading(allocationShell, false);
          setShellEmpty(allocationShell, true);
          setAllocationVisibility(true);
          chart.data.labels = [];
          chart.data.datasets[0].data = [];
          chart.update();
        });
    }

    function updateWealthForFund(fund) {
      const chart = ensureWealthChart();
      if (!chart) return;

      if (!fund || !fund.cnpj) {
        if (wealthSeries) wealthSeries.setData([]);
        setShellLoading(wealthShell, false);
        setShellEmpty(wealthShell, true);
        setWealthBadge(null, '');
        if (wealthShell) wealthShell.classList.remove('has-tooltip');
        return;
      }

      setShellLoading(wealthShell, true);
      setShellEmpty(wealthShell, false);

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
              const normalizado = parseLocaleNumber(row.normalizado);
              const cota = parseLocaleNumber(row.valor_cota);
              if (!Number.isFinite(normalizado)) return null;
              if (!row.data) return null;
              return {
                time: row.data,
                value: normalizado,
                cota: Number.isFinite(cota) ? cota : null,
                normalizado: normalizado,
                date: row.data,
              };
            })
            .filter(Boolean);

          if (wealthSeries) wealthSeries.setData(data);
          setShellLoading(wealthShell, false);
          setShellEmpty(wealthShell, !data.length);
          setWealthBadge(payload && payload.variacao_total, payload && payload.periodo);
          if (!data.length && wealthShell) wealthShell.classList.remove('has-tooltip');
          if (wealthChart && data.length) {
            wealthChart.timeScale().fitContent();
          }
        })
        .catch(function () {
          if (wealthSeries) wealthSeries.setData([]);
          setShellLoading(wealthShell, false);
          setShellEmpty(wealthShell, true);
          setWealthBadge(null, '');
          if (wealthShell) wealthShell.classList.remove('has-tooltip');
        });
    }

    function updateRiskReturnFromFunds(funds) {
      const chart = ensureRiskReturnChart();
      if (!chart) return;

      const maxBars = 10;

      let items = (funds || [])
        .filter(function (f) { return f && f.nome && f.cnpj; })
        .map(function (f) {
          const ret = parseLocaleNumber(f.rentabilidade_12m);
          const vol = f.volatilidade || 'Indisponível';
          return { cnpj: f.cnpj, nome: f.nome, retorno: ret, volatilidade: vol };
        })
        .filter(function (x) { return x.retorno != null; })
        .sort(function (a, b) { return b.retorno - a.retorno; });

      if (selectedFund && selectedFund.cnpj) {
        const already = items.some(function (x) { return x.cnpj === selectedFund.cnpj; });
        if (!already) {
          const match = (funds || []).find(function (f) { return f && f.cnpj === selectedFund.cnpj; });
          if (match) {
            const ret = parseLocaleNumber(match.rentabilidade_12m);
            if (ret != null) {
              items.push({
                cnpj: match.cnpj,
                nome: match.nome,
                retorno: ret,
                volatilidade: match.volatilidade || 'Indisponível',
              });
            }
          }
        }
      }

      items = items.slice(0, maxBars);
      rrItems = items.slice();

      if (!items.length) {
        setShellLoading(riskReturnShell, false);
        setShellEmpty(riskReturnShell, true);
        chart.data.labels = [];
        chart.data.datasets[0].data = [];
        chart.data.datasets[0].backgroundColor = [];
        chart.update();
        return;
      }

      setShellLoading(riskReturnShell, false);
      setShellEmpty(riskReturnShell, false);

      chart.data.labels = items.map(function (x) {
        const name = String(x.nome);
        const shortName = name.length > 18 ? name.slice(0, 18) + '…' : name;
        return shortName + ' · ' + x.volatilidade;
      });
      chart.data.datasets[0].data = items.map(function (x) { return Number(x.retorno.toFixed(1)); });
      chart.data.datasets[0].backgroundColor = items.map(function (x) {
        return volatilityColors[x.volatilidade] || volatilityColors['Indisponível'];
      });
      chart.update();
    }

    setShellEmpty(allocationShell, true);
    setShellEmpty(wealthShell, true);
    setShellEmpty(riskReturnShell, true);

    document.addEventListener('fund:selected', function (e) {
      const fund = e && e.detail ? e.detail : null;
      selectedFund = fund;
      updateAllocationForFund(fund);
      updateWealthForFund(fund);
      updateRiskReturnFromFunds(lastFilteredFunds);
    });

    document.addEventListener('funds:loading', function () {
      setShellLoading(riskReturnShell, true);
      setShellEmpty(riskReturnShell, false);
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
    const returnSubtitleEl = $(fundsRoot, '[data-fund-return-subtitle]');
    const volatilityEl = $(fundsRoot, '[data-fund-volatility]');
    const volatilitySubtitleEl = $(fundsRoot, '[data-fund-volatility-subtitle]');
    const horizonEl = $(fundsRoot, '[data-fund-horizon]');

    function setListMessage(message) {
      if (!listEl) return;
      listEl.innerHTML = '';
      const box = document.createElement('div');
      box.className = 'rounded-2xl border border-green-700 bg-gray-900/30 p-4 text-sm text-gray-400 backdrop-blur';
      box.textContent = message;
      listEl.appendChild(box);
    }

    function volatilityTone(label) {
      if (label === 'Baixa') return 'is-low';
      if (label === 'Média') return 'is-mid';
      if (label === 'Alta') return 'is-high';
      return 'is-neutral';
    }

    function markActiveByCnpj(cnpj) {
      if (!listEl) return;
      $all(listEl, '.fund-card').forEach(function (btn) {
        const isActive = cnpj && btn.dataset.cnpj === cnpj;
        btn.classList.toggle('is-active', Boolean(isActive));
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
    }

    function returnSubtitle(raw) {
      const n = normalizeReturn12m(raw);
      if (n == null) return '—';
      return n >= 0 ? 'acima do CDI' : 'abaixo do CDI';
    }

    function setReturnDisplay(raw) {
      if (returnEl) returnEl.textContent = formatReturn12m(raw);
      if (returnSubtitleEl) returnSubtitleEl.textContent = returnSubtitle(raw);
    }

    function volatilitySubtitle(label) {
      if (label === 'Baixa') return '🛡️ Baixa';
      if (label === 'Média') return '⚖️ Média';
      if (label === 'Alta') return '⚡ Alta';
      return '—';
    }

    function setVolatilityDisplay(label) {
      const value = label || 'Indisponível';
      if (volatilityEl) volatilityEl.textContent = value;
      if (volatilitySubtitleEl) volatilitySubtitleEl.textContent = volatilitySubtitle(value);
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
        const pct = parseLocaleNumber(row.percentual) || 0;
        fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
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

      window.fundoAtual = fund.cnpj || null;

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

      setReturnDisplay(fund.rentabilidade_12m);
      setVolatilityDisplay(fund.volatilidade);

      const derived = deriveRiskAndHorizon(fund);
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
            setReturnDisplay(detail && detail.rentabilidade_12m);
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
        btn.className = 'fund-card w-full rounded-2xl border border-green-700 bg-gray-900/30 p-4 text-left transition hover:bg-gray-900/50 backdrop-blur';
        btn.dataset.cnpj = fund.cnpj || '';
        btn.setAttribute('aria-pressed', 'false');
        const badge = fund.tem_carteira === false
          ? '<span class="ml-2 rounded-full border border-gray-700 bg-gray-900/30 px-2 py-0.5 text-[10px] font-semibold text-gray-300">Sem composição</span>'
          : '';
        const retornoLabel = formatReturn12m(fund.rentabilidade_12m);
        const volLabel = fund.volatilidade || 'Indisponível';
        const volClass = volatilityTone(volLabel);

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
          '</div>' +
          '<div class="mt-3 flex flex-wrap gap-2">' +
          '<span class="fund-badge is-return">Rentab. 12m: ' + retornoLabel + '</span>' +
          '<span class="fund-badge ' + volClass + '">Volatilidade: ' + volLabel + '</span>' +
          '</div>';

        btn.addEventListener('click', function () {
          setSelectedFund(fund);
          markActiveByCnpj(fund.cnpj);
        });

        listEl.appendChild(btn);
      });

      markActiveByCnpj(window.fundoAtual || null);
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
            markActiveByCnpj(match.cnpj);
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
      document.dispatchEvent(new CustomEvent('funds:loading'));

      fetchJson(API_BASE + qs({}))
        .then(function (payload) {
          funds = (payload && payload.results) || [];
          document.dispatchEvent(new CustomEvent('funds:loaded', { detail: { funds: funds } }));
          fillFiltersFromFunds();
          renderList();
          const restored = restoreSelectedFund();

          if (!restored && funds.length) {
            setSelectedFund(funds[0]);
            markActiveByCnpj(funds[0].cnpj);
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
