export function clearChildren(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export function buildTooltipLine(label, value) {
  const div = document.createElement('div');
  const strong = document.createElement('strong');
  strong.textContent = label;
  div.appendChild(strong);
  div.append(' ' + value);
  return div;
}

export function $(root, selector) {
  return root.querySelector(selector);
}

export function $all(root, selector) {
  return Array.from(root.querySelectorAll(selector));
}

export function fetchJson(url, signal) {
  return fetch(url, { credentials: 'same-origin', signal }).then(function (r) {
    if (!r.ok) {
      return r
        .json()
        .catch(function () {
          return null;
        })
        .then(function (payload) {
          const msg = payload && payload.detail ? payload.detail : 'Falha ao carregar dados.';
          throw new Error(msg);
        });
    }
    return r.json();
  });
}

export function formatPct(value) {
  const pct = Math.round((value || 0) * 100);
  return pct + '%';
}

export function parseLocaleNumber(value) {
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

export function normalizeReturn12m(raw) {
  if (raw == null) return null;
  const n = parseLocaleNumber(raw);
  if (!Number.isFinite(n)) return null;
  return n;
}

export function formatReturn12m(raw) {
  const pct = normalizeReturn12m(raw);
  if (pct == null) return '—';
  return pct.toFixed(1).replace('.', ',') + '%';
}

export function deriveRiskAndHorizon(fund) {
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

export function formatPercentNumber(value) {
  const n = parseLocaleNumber(value) || 0;
  return n.toFixed(2).replace('.', ',') + '%';
}

export function formatIsoDateShort(iso) {
  if (!iso || typeof iso !== 'string') return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return parts[2] + '/' + parts[1];
}

export function formatIsoDateLong(iso) {
  if (!iso || typeof iso !== 'string') return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return parts[2] + '/' + parts[1] + '/' + parts[0];
}

export function formatSignedPercent(value, decimals) {
  if (value == null) return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  const sign = n > 0 ? '+' : '';
  const digits = typeof decimals === 'number' ? decimals : 2;
  return sign + n.toFixed(digits).replace('.', ',') + '%';
}

export function formatCota(value) {
  if (value == null) return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return 'R$ ' + n.toFixed(4).replace('.', ',');
}

export function safeLoadSelectedFund() {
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

export function riskLabelToScore(label) {
  if (label === 'Baixo') return 3;
  if (label === 'Médio') return 6;
  if (label === 'Alto') return 9;
  return 0;
}
