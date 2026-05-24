import {
  $,
  $all,
  clearChildren,
  fetchJson,
  parseLocaleNumber,
  normalizeReturn12m,
  formatReturn12m,
  formatPercentNumber,
  deriveRiskAndHorizon,
  safeLoadSelectedFund,
} from './dashboard-helpers.js';

export function initFunds(root) {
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
  let detailAbort = null;
  let loadAbort = null;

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
    clearChildren(listEl);
    const box = document.createElement('div');
    box.className = 'rounded-2xl border border-green-700 bg-gray-900/30 p-4 text-sm text-gray-300 backdrop-blur';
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

  function abbreviateFundName(name) {
    if (!name) return name;
    return name.trim();
  }

  function fillSelect(select, options) {
    if (!select) return;
    const keepFirst = select.querySelector('option[value=""]');
    clearChildren(select);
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
    clearChildren(compEl);

    (itens || []).forEach(function (row) {
      const wrapper = document.createElement('div');
      wrapper.className = 'space-y-1';

      const head = document.createElement('div');
      head.className = 'flex items-center justify-between text-xs text-gray-300';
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
      empty.className = 'text-sm text-gray-300';
      empty.textContent = 'Sem composição disponível.';
      compEl.appendChild(empty);
    }
  }

  function setSelectedFund(fund) {
    if (!fund) return;

    window.fundoAtual = fund.cnpj || null;

    try {
      localStorage.setItem(
        'selectedFund',
        JSON.stringify({
          cnpj: fund.cnpj,
          nome: fund.nome,
          classe: fund.classe,
          subclasse: fund.subclasse,
          rentabilidade_12m: fund.rentabilidade_12m,
          tem_carteira: fund.tem_carteira,
        }),
      );
    } catch {}

    if (nameEl) nameEl.textContent = abbreviateFundName(fund.nome);
    if (metaEl) {
      metaEl.textContent = fund.classe + ' / ' + fund.subclasse;
    }

    setReturnDisplay(fund.rentabilidade_12m);
    setVolatilityDisplay(fund.volatilidade);

    const derived = deriveRiskAndHorizon(fund);
    if (horizonEl) horizonEl.textContent = derived.prazo;

    if (compEl) {
      clearChildren(compEl);
      const loading = document.createElement('div');
      loading.className = 'text-sm text-gray-300';
      loading.textContent = 'Carregando composição...';
      compEl.appendChild(loading);
    }

    if (detailAbort) detailAbort.abort();
    detailAbort = new AbortController();

    const maybeHasCarteira = fund.tem_carteira;
    if (maybeHasCarteira === false) {
      renderCarteira(fund, { itens: [] });
    } else {
      fetchJson(API_BASE + encodeURIComponent(fund.cnpj) + '/carteira/', detailAbort.signal)
        .then(function (payload) {
          renderCarteira(fund, payload);
        })
        .catch(function () {
          renderCarteira(fund, { itens: [] });
        });
    }

    if (fund.rentabilidade_12m == null) {
      fetchJson(API_BASE + encodeURIComponent(fund.cnpj) + '/', detailAbort.signal)
        .then(function (detail) {
          setReturnDisplay(detail && detail.rentabilidade_12m);
        })
        .catch(function () {});
    }

    document.dispatchEvent(new CustomEvent('fund:selected', { detail: fund }));
  }

  function renderList() {
    if (!listEl) return;
    const items = filterFunds();

    emitFilteredFunds(items);

    clearChildren(listEl);
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'rounded-2xl border border-green-700 bg-gray-900/30 p-4 text-sm text-gray-300 backdrop-blur';
      empty.textContent = 'Nenhum fundo encontrado com esses filtros.';
      listEl.appendChild(empty);
      return;
    }

    items.forEach(function (fund) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'fund-card w-full rounded-xl border border-green-700/70 bg-gray-900/25 px-4 py-3 text-left transition-all duration-150 hover:bg-gray-900/40 hover:border-green-600/80 backdrop-blur group';
      btn.dataset.cnpj = fund.cnpj || '';
      btn.setAttribute('aria-pressed', 'false');
      const retornoLabel = formatReturn12m(fund.rentabilidade_12m);
      const volLabel = fund.volatilidade || 'Indisponível';
      const volClass = volatilityTone(volLabel);

      const nameRow = document.createElement('div');
      nameRow.className = 'flex items-start justify-between gap-2 min-w-0';

      const nameDiv = document.createElement('div');
      nameDiv.className = 'text-sm font-semibold text-white leading-snug min-w-0';
      nameDiv.textContent = abbreviateFundName(fund.nome);
      nameRow.insertBefore(nameDiv, nameRow.firstChild);

      const metaDiv = document.createElement('div');
      metaDiv.className = 'mt-1 text-xs text-gray-400 leading-snug';
      metaDiv.textContent = fund.classe + ' / ' + fund.subclasse;

      const badgesDiv = document.createElement('div');
      badgesDiv.className = 'mt-2.5 flex flex-wrap gap-1.5';

      const returnSpan = document.createElement('span');
      returnSpan.className = 'fund-badge is-return';
      returnSpan.textContent = 'Rentab. 12m: ' + retornoLabel;
      badgesDiv.appendChild(returnSpan);

      const volSpan = document.createElement('span');
      volSpan.className = 'fund-badge ' + volClass;
      volSpan.textContent = 'Volatilidade: ' + volLabel;
      badgesDiv.appendChild(volSpan);

      btn.appendChild(nameRow);
      btn.appendChild(metaDiv);
      btn.appendChild(badgesDiv);

      btn.addEventListener('click', function () {
        setSelectedFund(fund);
        markActiveByCnpj(fund.cnpj);
      });

      listEl.appendChild(btn);
    });

    markActiveByCnpj(window.fundoAtual || null);
  }

  function fillFiltersFromFunds() {
    fillSelect(
      classeSelect,
      uniqueSorted(
        funds.map(function (f) {
          return f.classe;
        }),
      ),
    );
    refreshSubclasses();
  }

  function refreshSubclasses() {
    const classe = (classeSelect && classeSelect.value) || '';
    const subs = funds
      .filter(function (f) {
        return !classe || f.classe === classe;
      })
      .map(function (f) {
        return f.subclasse;
      });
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
    const saved = safeLoadSelectedFund();
    if (!saved) return false;
    const match = funds.find(function (f) {
      return f.cnpj === saved.cnpj;
    });
    if (match) {
      setSelectedFund(match);
      markActiveByCnpj(match.cnpj);
      return true;
    }
    return false;
  }

  function initWithFunds(fundsList) {
    document.dispatchEvent(new CustomEvent('funds:loaded', { detail: { funds: fundsList } }));
    fillFiltersFromFunds();
    renderList();
    const restored = restoreSelectedFund();

    if (!restored && fundsList.length) {
      setSelectedFund(fundsList[0]);
      markActiveByCnpj(fundsList[0].cnpj);
    }
  }

  function loadFunds() {
    if (loading) return;
    loading = true;
    setListMessage('Carregando fundos...');
    document.dispatchEvent(new CustomEvent('funds:loading'));

    if (loadAbort) loadAbort.abort();
    loadAbort = new AbortController();

    fetchJson(API_BASE + qs({}), loadAbort.signal)
      .then(function (payload) {
        funds = (payload && payload.results) || [];
        funds = funds.filter(function (f) {
          return f && f.nome && !f.nome.toLowerCase().includes('agile');
        });
        initWithFunds(funds);
        if (!funds.length) {
          setListMessage('Nenhum fundo encontrado.');
        }
      })
      .catch(function () {
        funds = [];
        initWithFunds(funds);
        setListMessage('Erro ao carregar fundos. Verifique a conexão com a API.');
      })
      .finally(function () {
        loading = false;
      });
  }

  loadFunds();
}
