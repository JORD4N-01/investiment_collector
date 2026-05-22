import Chart from 'chart.js/auto';
import * as LightweightCharts from 'lightweight-charts';
import {
  $, clearChildren, buildTooltipLine, fetchJson, parseLocaleNumber,
  formatCota, formatIsoDateShort, formatIsoDateLong, formatSignedPercent,
} from './dashboard-helpers.js';

export function initCharts(root) {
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

  let allocationAbort = null;
  let wealthAbort = null;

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

        clearChildren(wealthTooltip);
        wealthTooltip.appendChild(buildTooltipLine('Data:', dateLabel));
        wealthTooltip.appendChild(buildTooltipLine('Cota:', cotaLabel));
        wealthTooltip.appendChild(buildTooltipLine('Variação desde início:', variacaoLabel));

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

    if (allocationAbort) allocationAbort.abort();
    allocationAbort = new AbortController();

    fetchJson('/api/fundos/' + encodeURIComponent(fund.cnpj) + '/carteira/', allocationAbort.signal)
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

    if (wealthAbort) wealthAbort.abort();
    wealthAbort = new AbortController();

    const now = new Date();
    const start = new Date(now);
    start.setDate(start.getDate() - 180);

    const pad2 = function (n) { return String(n).padStart(2, '0'); };
    const inicio = start.getFullYear() + '-' + pad2(start.getMonth() + 1) + '-' + pad2(start.getDate());

    fetchJson('/api/fundos/' + encodeURIComponent(fund.cnpj) + '/historico/?inicio=' + encodeURIComponent(inicio), wealthAbort.signal)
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
