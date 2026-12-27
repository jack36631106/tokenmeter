export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeJsonInline(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

export function formatPer1M(val) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  const n = Number(val);
  if (n === 0) return '$0.00';
  if (n < 0.01) return '$' + n.toFixed(4);
  if (n < 0.1) return '$' + n.toFixed(3);
  if (n < 10) return '$' + n.toFixed(2);
  return '$' + n.toFixed(2);
}

export function formatUsd(val) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  const n = Number(val);
  if (n >= 1000) return '$' + Math.round(n).toLocaleString('en-US');
  if (n >= 100) return '$' + n.toFixed(0);
  if (n >= 1) return '$' + n.toFixed(2);
  if (n >= 0.01) return '$' + n.toFixed(3);
  return '$' + n.toFixed(4);
}

export function formatContext(tokens) {
  const n = Number(tokens || 0);
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return (Number.isInteger(m) ? m : m.toFixed(1)) + 'M';
  }
  if (n >= 1_000) {
    return Math.round(n / 1_000) + 'K';
  }
  return n ? String(n) : '—';
}

export function formatNumber(val) {
  return Number(val || 0).toLocaleString('en-US');
}

export function shortModelName(name) {
  const s = String(name || '');
  const idx = s.indexOf(': ');
  return idx !== -1 ? s.slice(idx + 2).trim() : s.trim();
}

export function csvEscape(val) {
  if (val === null || val === undefined) return '';
  let str = String(val);
  // Neutralize CSV formula injection (Excel / Google Sheets) while preserving negative numbers
  if (typeof val !== 'number' && /^[=+\-@\t\r]/.test(str) && !/^-\d+(?:\.\d+)?$/.test(str)) {
    str = "'" + str;
  }
  if (/[",\n\r]/.test(str)) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

export function createUrlHelpers(siteConfig) {
  const origin = String(siteConfig.siteOrigin || '').replace(/\/+$/, '');
  const rawBase = String(siteConfig.basePath || '').trim();
  const basePath = rawBase ? '/' + rawBase.replace(/^\/+|\/+$/g, '') : '';

  function urlFor(pathname = '/') {
    const clean = String(pathname || '/');
    if (clean === '/' || clean === '') return basePath ? `${basePath}/` : '/';
    const normalized = clean.startsWith('/') ? clean : `/${clean}`;
    return `${basePath}${normalized}`;
  }

  function fullUrlFor(pathname = '/') {
    return `${origin}${urlFor(pathname)}`;
  }

  return { origin, basePath, urlFor, fullUrlFor };
}

export function affiliateRel(entry) {
  return entry?.isAffiliate ? 'noopener noreferrer sponsored' : 'noopener noreferrer';
}

export function formatDateShort(iso) {
  if (!iso) return 'Today';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return String(iso).slice(0, 10);
  }
}

export function pickGpuForVram(vramGB, gpus) {
  for (const gpu of gpus) {
    if (vramGB <= gpu.usableVramGB) return gpu;
  }
  return gpus[gpus.length - 1];
}
