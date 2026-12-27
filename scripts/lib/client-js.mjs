export const CLIENT_JS = `(() => {
  'use strict';

  const BASE = (document.body.dataset.basePath || '').replace(/\\/+$/, '');
  const u = (p) => BASE + (p.startsWith('/') ? p : '/' + p);
  const safeSlug = (s) => String(s ?? '').replace(/[^a-z0-9-]/g, '');

  let PAGE_DATA = {};
  const dataEl = document.getElementById('tm-page-data');
  if (dataEl && dataEl.textContent) {
    try {
      PAGE_DATA = JSON.parse(dataEl.textContent) || {};
    } catch {
      PAGE_DATA = {};
    }
  }

  const ALLOWED_HOSTS = String(document.body.dataset.allowedHosts || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  function hostAllowed(hostname) {
    const h = String(hostname || '').toLowerCase().replace(/\\.$/, '');
    if (!h || h === 'localhost' || /^\\d{1,3}(?:\\.\\d{1,3}){3}$/.test(h) || h.includes(':')) return false;
    if (h.split('.').some((part) => part.startsWith('xn--'))) return false;
    return ALLOWED_HOSTS.some((d) => h === d || h.endsWith('.' + d));
  }

  // Click-time payment & affiliate anti-hijacking guard
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-verified-external]');
    if (!link) return;
    try {
      const target = new URL(link.href);
      if (target.protocol !== 'https:' || target.username || target.password || !hostAllowed(target.hostname)) {
        e.preventDefault();
        showToast('Blocked unverified external payment/partner URL.');
      }
    } catch {
      e.preventDefault();
      showToast('Blocked invalid external URL.');
    }
  });

  const fmtUsd = (n) => {
    if (!Number.isFinite(n)) return '—';
    if (n >= 1000) return '$' + Math.round(n).toLocaleString('en-US');
    if (n >= 100) return '$' + n.toFixed(0);
    if (n >= 1) return '$' + n.toFixed(2);
    if (n >= 0.01) return '$' + n.toFixed(3);
    return '$' + n.toFixed(4);
  };

  const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');

  const fmtCtx = (t) => {
    const n = Number(t || 0);
    if (n >= 1e6) {
      const m = n / 1e6;
      return (Number.isInteger(m) ? m : m.toFixed(1)) + 'M';
    }
    if (n >= 1e3) return Math.round(n / 1e3) + 'K';
    return n ? String(n) : '—';
  };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function showToast(msg) {
    const el = document.getElementById('tm-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__tmToastTimer);
    window.__tmToastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function calcMonthlyCost(m, reqPerDay, inTok, outTok, cacheHitPct, useBatch) {
    const monthReqs = reqPerDay * 30;
    const totalInM = (monthReqs * inTok) / 1e6;
    const totalOutM = (monthReqs * outTok) / 1e6;
    const hit = Math.max(0, Math.min(0.95, cacheHitPct / 100));

    let inPrice = m.inputPer1M;
    let outPrice = m.outputPer1M;
    if (useBatch && m.batchInputPer1M && m.batchOutputPer1M) {
      inPrice = m.batchInputPer1M;
      outPrice = m.batchOutputPer1M;
    }

    const cachePrice = m.cacheReadPer1M !== null && m.cacheReadPer1M !== undefined
      ? Math.min(m.cacheReadPer1M, inPrice)
      : inPrice * 0.5;

    const effInCost = totalInM * ((1 - hit) * inPrice + hit * cachePrice);
    const effOutCost = totalOutM * outPrice;
    return effInCost + effOutCost;
  }

  // Theme switcher (light paper / warm obsidian dark)
  const themeBtn = document.querySelector('[data-theme-toggle]');
  const rootEl = document.documentElement;
  const sysDark = () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const currentTheme = () => rootEl.dataset.theme || (sysDark() ? 'dark' : 'light');
  const syncThemeLabel = () => {
    if (!themeBtn) return;
    themeBtn.textContent = currentTheme() === 'dark' ? 'Light' : 'Dark';
  };
  try {
    const saved = localStorage.getItem('tm-theme');
    if (saved === 'light' || saved === 'dark') rootEl.dataset.theme = saved;
  } catch { /* ignore storage errors */ }
  syncThemeLabel();
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      rootEl.dataset.theme = next;
      try { localStorage.setItem('tm-theme', next); } catch { /* ignore */ }
      syncThemeLabel();
    });
  }

  // Mobile menu
  const menuBtn = document.querySelector('[data-menu-toggle]');
  const navLinks = document.querySelector('[data-nav-links]');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Copy buttons
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy-target]');
    if (!btn) return;
    const target = document.getElementById(btn.dataset.copyTarget);
    if (!target) return;
    try {
      await navigator.clipboard.writeText(target.textContent || '');
      showToast('Copied to clipboard');
    } catch {
      showToast('Copy failed — select manually');
    }
  });

  // 1) HOMEPAGE HERO MULTI-MODEL CALCULATOR
  const heroCalc = document.getElementById('hero-calc');
  if (heroCalc && Array.isArray(PAGE_DATA.heroModels)) {
    const models = PAGE_DATA.heroModels;
    const rpd = document.getElementById('hc-rpd');
    const inT = document.getElementById('hc-in');
    const outT = document.getElementById('hc-out');
    const cache = document.getElementById('hc-cache');
    const batch = document.getElementById('hc-batch');
    const barsEl = document.getElementById('hc-bars');
    const summaryEl = document.getElementById('hc-summary');

    const logSteps = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];
    const renderHero = () => {
      const reqDay = logSteps[Number(rpd.value)] || 10000;
      const inTok = Number(inT.value);
      const outTok = Number(outT.value);
      const cachePct = Number(cache.value);
      const isBatch = Boolean(batch.checked);

      document.getElementById('hc-rpd-val').textContent = fmtNum(reqDay) + '/day';
      document.getElementById('hc-in-val').textContent = fmtNum(inTok) + ' tok';
      document.getElementById('hc-out-val').textContent = fmtNum(outTok) + ' tok';
      document.getElementById('hc-cache-val').textContent = cachePct + '%';

      const rows = models.map((m) => ({
        ...m,
        monthly: calcMonthlyCost(m, reqDay, inTok, outTok, cachePct, isBatch),
      })).sort((a, b) => a.monthly - b.monthly);

      const maxCost = Math.max(...rows.map((r) => r.monthly), 0.01);
      const cheapest = rows[0];
      const priciest = rows[rows.length - 1];
      const savingsPct = priciest.monthly > 0
        ? (cheapest.monthly > 0 ? Math.min(99, Math.round((1 - cheapest.monthly / priciest.monthly) * 100)) : 100)
        : 0;

      if (summaryEl) {
        const monthlyM = ((reqDay * 30 * (inTok + outTok)) / 1e6).toFixed(1);
        summaryEl.innerHTML = '<strong>' + esc(cheapest.shortName) + '</strong> is lowest at <strong class="text-signal">' + fmtUsd(cheapest.monthly) + '/mo</strong> for ' + fmtNum(monthlyM) + 'M tokens — saving up to ' + savingsPct + '% (' + fmtUsd(Math.max(0, priciest.monthly - cheapest.monthly)) + '/mo) versus ' + esc(priciest.shortName) + '.';
      }

      barsEl.innerHTML = rows.map((r, i) => {
        const pct = Math.max(3, Math.round((r.monthly / maxCost) * 100));
        const intel = r.intelligenceIndex ? 'Intelligence ' + r.intelligenceIndex : (r.isOpenWeight ? 'Open-weight' : r.provider);
        const batchBadge = isBatch && r.batchInputPer1M ? ' · Batch' : '';
        return '<div class="bar-item' + (i === 0 ? ' winner' : '') + '">'
          + '<div class="bar-top">'
          + '<span class="bar-name"><a href="' + u('/models/' + safeSlug(r.slug) + '/') + '">' + esc(r.shortName) + '</a></span>'
          + '<span class="bar-cost">' + fmtUsd(r.monthly) + '/mo</span>'
          + '</div>'
          + '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div>'
          + '<div class="bar-meta"><span>' + esc(r.provider) + ' · ' + esc(intel) + batchBadge + '</span><span>' + fmtUsd(r.monthly * 12) + '/yr · ' + fmtCtx(r.contextLength) + ' ctx</span></div>'
          + '</div>';
      }).join('');
    };

    [rpd, inT, outT, cache, batch].forEach((el) => el && el.addEventListener('input', renderHero));
    renderHero();
  }

  // 2) HOMEPAGE LEADERBOARD FILTER / SEARCH / SORT
  const lbTable = document.getElementById('leaderboard-table');
  if (lbTable) {
    const tbody = lbTable.querySelector('tbody');
    const allRows = Array.from(tbody.querySelectorAll('tr'));
    const searchInput = document.getElementById('lb-search');
    const tabBtns = Array.from(document.querySelectorAll('[data-lb-filter]'));
    const headers = Array.from(lbTable.querySelectorAll('th.sortable'));
    const countEl = document.getElementById('lb-count');

    let activeFilter = 'all';
    let sortKey = 'intel';
    let sortDir = -1;

    const applyLeaderboard = () => {
      const q = (searchInput?.value || '').trim().toLowerCase();
      const matched = allRows.filter((tr) => {
        if (q && !tr.dataset.search.includes(q)) return false;
        if (activeFilter === 'open') return tr.dataset.open === '1';
        if (activeFilter === 'vision') return tr.dataset.vision === '1';
        if (activeFilter === 'ctx1m') return Number(tr.dataset.ctx) >= 1000000;
        if (activeFilter === 'value') return Number(tr.dataset.value) > 0;
        if (activeFilter === 'bench') return Number(tr.dataset.intel) > 0;
        return true;
      });

      matched.sort((a, b) => {
        const av = Number(a.dataset[sortKey] || (sortDir === 1 ? 1e12 : -1));
        const bv = Number(b.dataset[sortKey] || (sortDir === 1 ? 1e12 : -1));
        if (sortKey === 'intel' || sortKey === 'value' || sortKey === 'ctx') {
          const an = Number(a.dataset[sortKey] || -1);
          const bn = Number(b.dataset[sortKey] || -1);
          return (an - bn) * sortDir;
        }
        return (av - bv) * sortDir;
      });

      allRows.forEach((tr) => { tr.style.display = 'none'; });
      matched.forEach((tr) => {
        tr.style.display = '';
        tbody.appendChild(tr);
      });
      headers.forEach((th) => {
        if (th.dataset.sort === sortKey) th.setAttribute('aria-sort', sortDir === 1 ? 'ascending' : 'descending');
        else th.setAttribute('aria-sort', 'none');
      });
      if (countEl) countEl.textContent = 'Showing ' + matched.length + ' of ' + allRows.length + ' models';
    };

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        tabBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeFilter = btn.dataset.lbFilter;
        if (activeFilter === 'value') { sortKey = 'value'; sortDir = -1; }
        else if (activeFilter === 'bench') { sortKey = 'intel'; sortDir = -1; }
        applyLeaderboard();
      });
    });

    headers.forEach((th) => {
      th.addEventListener('click', () => {
        const key = th.dataset.sort;
        if (sortKey === key) sortDir *= -1;
        else {
          sortKey = key;
          sortDir = (key === 'input' || key === 'output' || key === 'blended') ? 1 : -1;
        }
        applyLeaderboard();
      });
    });

    if (searchInput) searchInput.addEventListener('input', applyLeaderboard);
  }

  // 3) MODEL DETAIL TCO CALCULATOR
  const modelCalc = document.getElementById('model-tco-calc');
  if (modelCalc && PAGE_DATA.model) {
    const m = PAGE_DATA.model;
    const alts = PAGE_DATA.alts || [];
    const rpd = document.getElementById('mc-rpd');
    const inT = document.getElementById('mc-in');
    const outT = document.getElementById('mc-out');
    const cache = document.getElementById('mc-cache');
    const batch = document.getElementById('mc-batch');
    const resMonth = document.getElementById('mc-monthly');
    const resYear = document.getElementById('mc-annual');
    const resPerReq = document.getElementById('mc-per-req');
    const altBars = document.getElementById('mc-alt-bars');
    const breakEvenEl = document.getElementById('mc-breakeven');
    const gpuMonthly = Number(modelCalc.dataset.gpuMonthly || 0);
    const gpuName = modelCalc.dataset.gpuName || '';

    const updateModelCalc = () => {
      const reqDay = Number(rpd.value);
      const inTok = Number(inT.value);
      const outTok = Number(outT.value);
      const cachePct = Number(cache.value);
      const isBatch = Boolean(batch && batch.checked);

      document.getElementById('mc-rpd-val').textContent = fmtNum(reqDay) + '/day';
      document.getElementById('mc-in-val').textContent = fmtNum(inTok) + ' tok';
      document.getElementById('mc-out-val').textContent = fmtNum(outTok) + ' tok';
      document.getElementById('mc-cache-val').textContent = cachePct + '%';

      const monthly = calcMonthlyCost(m, reqDay, inTok, outTok, cachePct, isBatch);
      resMonth.textContent = fmtUsd(monthly);
      resYear.textContent = fmtUsd(monthly * 12);
      resPerReq.textContent = '$' + (monthly / (reqDay * 30)).toFixed(5);

      if (breakEvenEl && gpuMonthly > 0) {
        if (monthly > gpuMonthly) {
          breakEvenEl.innerHTML = '<strong class="text-signal">Self-hosting saves ' + fmtUsd(monthly - gpuMonthly) + '/mo</strong> on ' + esc(gpuName) + ' (' + fmtUsd(gpuMonthly) + '/mo 24/7).';
        } else {
          const mult = monthly > 0 ? (gpuMonthly / monthly) : 0;
          breakEvenEl.innerHTML = 'API is cheaper right now. Self-hosting on ' + esc(gpuName) + ' (' + fmtUsd(gpuMonthly) + '/mo) breaks even at <strong>' + fmtNum(Math.ceil(reqDay * mult)) + ' req/day</strong>.';
        }
      }

      if (altBars) {
        const items = [m, ...alts].map((item) => ({
          ...item,
          cost: calcMonthlyCost(item, reqDay, inTok, outTok, cachePct, isBatch),
        })).sort((a, b) => a.cost - b.cost);
        const maxC = Math.max(...items.map((x) => x.cost), 0.01);
        altBars.innerHTML = items.map((x, idx) => {
          const pct = Math.max(4, Math.round((x.cost / maxC) * 100));
          const isCurrent = x.slug === m.slug;
          return '<div class="bar-item' + (idx === 0 ? ' winner' : '') + '">'
            + '<div class="bar-top"><span class="bar-name">'
            + (isCurrent ? esc(x.shortName) + ' <span class="badge">Current</span>' : '<a href="' + u('/models/' + safeSlug(x.slug) + '/') + '">' + esc(x.shortName) + '</a>')
            + '</span><span class="bar-cost">' + fmtUsd(x.cost) + '/mo</span></div>'
            + '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div>'
            + '</div>';
        }).join('');
      }
    };

    [rpd, inT, outT, cache, batch].forEach((el) => el && el.addEventListener('input', updateModelCalc));
    updateModelCalc();
  }

  // 4) COMPARE HEAD-TO-HEAD CALCULATOR
  const cmpCalc = document.getElementById('compare-calc');
  if (cmpCalc && PAGE_DATA.pair) {
    const { a, b } = PAGE_DATA.pair;
    const rpd = document.getElementById('cc-rpd');
    const inT = document.getElementById('cc-in');
    const outT = document.getElementById('cc-out');
    const cache = document.getElementById('cc-cache');

    const updateCmp = () => {
      const reqDay = Number(rpd.value);
      const inTok = Number(inT.value);
      const outTok = Number(outT.value);
      const cachePct = Number(cache.value);

      document.getElementById('cc-rpd-val').textContent = fmtNum(reqDay) + '/day';
      document.getElementById('cc-in-val').textContent = fmtNum(inTok) + ' tok';
      document.getElementById('cc-out-val').textContent = fmtNum(outTok) + ' tok';
      document.getElementById('cc-cache-val').textContent = cachePct + '%';

      const costA = calcMonthlyCost(a, reqDay, inTok, outTok, cachePct, false);
      const costB = calcMonthlyCost(b, reqDay, inTok, outTok, cachePct, false);
      const diff = Math.abs(costA - costB);
      const hi = Math.max(costA, costB, 0.0001);
      const pct = Math.round((diff / hi) * 100);
      const winner = costA <= costB ? a : b;

      document.getElementById('cc-cost-a').textContent = fmtUsd(costA);
      document.getElementById('cc-cost-b').textContent = fmtUsd(costB);
      document.getElementById('cc-save-mo').textContent = fmtUsd(diff);
      document.getElementById('cc-save-sub').textContent = winner.shortName + ' is ' + pct + '% cheaper (' + fmtUsd(diff * 12) + '/yr saved)';
      document.getElementById('cc-bar-a').style.width = Math.max(4, Math.round((costA / hi) * 100)) + '%';
      document.getElementById('cc-bar-b').style.width = Math.max(4, Math.round((costB / hi) * 100)) + '%';
    };

    [rpd, inT, outT, cache].forEach((el) => el && el.addEventListener('input', updateCmp));
    updateCmp();
  }

  // 5) COMPARE HUB ANY-2-MODEL PICKER
  const customCmp = document.getElementById('custom-compare-hub');
  if (customCmp && Array.isArray(PAGE_DATA.allModels)) {
    const models = PAGE_DATA.allModels;
    const selA = document.getElementById('pick-a');
    const selB = document.getElementById('pick-b');
    const out = document.getElementById('pick-output');

    const params = new URLSearchParams(window.location.search);
    if (params.get('a') && models.some((m) => m.slug === params.get('a'))) selA.value = params.get('a');
    if (params.get('b') && models.some((m) => m.slug === params.get('b'))) selB.value = params.get('b');

    const renderPick = () => {
      const a = models.find((m) => m.slug === selA.value) || models[0];
      const b = models.find((m) => m.slug === selB.value) || models[1];
      const costA = calcMonthlyCost(a, 10000, 1500, 500, 30, false);
      const costB = calcMonthlyCost(b, 10000, 1500, 500, 30, false);
      const diff = Math.abs(costA - costB);
      const winner = costA <= costB ? a : b;
      const pct = Math.max(costA, costB) > 0 ? Math.round((diff / Math.max(costA, costB)) * 100) : 0;

      const url = new URL(window.location.href);
      url.searchParams.set('a', a.slug);
      url.searchParams.set('b', b.slug);
      window.history.replaceState({}, '', url);

      out.innerHTML = '<div class="result-grid">'
        + '<div class="result-box' + (costA <= costB ? ' highlight' : '') + '"><div class="result-k">' + esc(a.shortName) + '</div><div class="result-v">' + fmtUsd(costA) + '</div><div class="result-s">In $' + a.inputPer1M + ' / Out $' + a.outputPer1M + ' per 1M · ' + fmtCtx(a.contextLength) + ' ctx</div></div>'
        + '<div class="result-box' + (costB < costA ? ' highlight' : '') + '"><div class="result-k">' + esc(b.shortName) + '</div><div class="result-v">' + fmtUsd(costB) + '</div><div class="result-s">In $' + b.inputPer1M + ' / Out $' + b.outputPer1M + ' per 1M · ' + fmtCtx(b.contextLength) + ' ctx</div></div>'
        + '<div class="result-box"><div class="result-k">Monthly Difference (300K req)</div><div class="result-v">' + fmtUsd(diff) + '</div><div class="result-s">' + esc(winner.shortName) + ' saves ' + pct + '%/mo</div></div>'
        + '</div>'
        + '<div style="display:flex;gap:10px;flex-wrap:wrap;">'
        + '<a class="btn btn-secondary btn-sm" href="' + u('/models/' + safeSlug(a.slug) + '/') + '">Inspect ' + esc(a.shortName) + '</a>'
        + '<a class="btn btn-secondary btn-sm" href="' + u('/models/' + safeSlug(b.slug) + '/') + '">Inspect ' + esc(b.shortName) + '</a>'
        + '</div>';
    };

    selA.addEventListener('change', renderPick);
    selB.addEventListener('change', renderPick);
    renderPick();
  }

  // 6) DEDICATED WORKLOAD CALCULATORS
  const calcType = document.body.dataset.calcType || '';
  if (calcType === 'rag' && Array.isArray(PAGE_DATA.calcModels)) {
    const models = PAGE_DATA.calcModels;
    const sel = document.getElementById('rag-model');
    const convs = document.getElementById('rag-convs');
    const turns = document.getElementById('rag-turns');
    const chunks = document.getElementById('rag-chunks');
    const chunkTok = document.getElementById('rag-chunk-tok');
    const cache = document.getElementById('rag-cache');
    const outTok = document.getElementById('rag-out');

    const run = () => {
      const m = models.find((x) => x.slug === sel.value) || models[0];
      const totalReqsPerDay = Number(convs.value) * Number(turns.value);
      const ragIn = Number(chunks.value) * Number(chunkTok.value) + 600;
      const monthly = calcMonthlyCost(m, totalReqsPerDay, ragIn, Number(outTok.value), Number(cache.value), false);
      const uncached = calcMonthlyCost(m, totalReqsPerDay, ragIn, Number(outTok.value), 0, false);

      document.getElementById('rag-convs-val').textContent = fmtNum(convs.value);
      document.getElementById('rag-turns-val').textContent = turns.value;
      document.getElementById('rag-chunks-val').textContent = chunks.value;
      document.getElementById('rag-chunk-tok-val').textContent = chunkTok.value + ' tok';
      document.getElementById('rag-cache-val').textContent = cache.value + '%';
      document.getElementById('rag-out-val').textContent = outTok.value + ' tok';

      document.getElementById('rag-monthly').textContent = fmtUsd(monthly);
      document.getElementById('rag-per-conv').textContent = fmtUsd(monthly / (Number(convs.value) * 30));
      document.getElementById('rag-saved').textContent = fmtUsd(Math.max(0, uncached - monthly));
      document.getElementById('rag-tokens-sub').textContent = fmtNum(Math.round((totalReqsPerDay * 30 * (ragIn + Number(outTok.value))) / 1e6)) + 'M tokens/month';
    };
    [sel, convs, turns, chunks, chunkTok, cache, outTok].forEach((e) => e && e.addEventListener('input', run));
    run();
  }

  if (calcType === 'coding' && Array.isArray(PAGE_DATA.calcModels)) {
    const models = PAGE_DATA.calcModels;
    const sel = document.getElementById('code-model');
    const devs = document.getElementById('code-devs');
    const tasks = document.getElementById('code-tasks');
    const steps = document.getElementById('code-steps');
    const ctx = document.getElementById('code-ctx');
    const cache = document.getElementById('code-cache');

    const run = () => {
      const m = models.find((x) => x.slug === sel.value) || models[0];
      const workDays = 22;
      const reqsPerMonth = Number(devs.value) * Number(tasks.value) * Number(steps.value) * workDays;
      const monthly = calcMonthlyCost(m, reqsPerMonth / 30, Number(ctx.value), 900, Number(cache.value), false);
      const perDev = monthly / Number(devs.value);

      document.getElementById('code-devs-val').textContent = devs.value + ' devs';
      document.getElementById('code-tasks-val').textContent = tasks.value + '/day';
      document.getElementById('code-steps-val').textContent = steps.value + ' steps';
      document.getElementById('code-ctx-val').textContent = fmtNum(ctx.value) + ' tok';
      document.getElementById('code-cache-val').textContent = cache.value + '%';

      document.getElementById('code-monthly').textContent = fmtUsd(monthly);
      document.getElementById('code-per-dev').textContent = fmtUsd(perDev);
      document.getElementById('code-vs-seat').textContent = perDev <= 20 ? 'Beats $20 flat seat' : Math.round((perDev / 20) * 10) / 10 + '× $20 flat seat';
    };
    [sel, devs, tasks, steps, ctx, cache].forEach((e) => e && e.addEventListener('input', run));
    run();
  }

  if (calcType === 'vram' && Array.isArray(PAGE_DATA.gpus)) {
    const gpus = PAGE_DATA.gpus;
    const paramsEl = document.getElementById('vr-params');
    const quantEl = document.getElementById('vr-quant');
    const ctxEl = document.getElementById('vr-ctx');
    const concEl = document.getElementById('vr-conc');
    const qBytes = { fp16: 2.0, bf16: 2.0, int8: 1.05, q6: 0.82, q5: 0.70, q4: 0.58, iq3: 0.44 };

    const run = () => {
      const pB = Number(paramsEl.value);
      const q = quantEl.value;
      const ctxK = Number(ctxEl.value);
      const conc = Number(concEl.value);
      const bytes = qBytes[q] || 0.58;

      const weightsGB = pB * bytes * 1.06;
      const kvGB = (pB / 70) * 0.32 * ctxK * conc;
      const overheadGB = Math.max(1.5, weightsGB * 0.08 + 1.0);
      const totalGB = weightsGB + kvGB + overheadGB;

      let rec = gpus[gpus.length - 1];
      for (const g of gpus) {
        if (totalGB <= g.usableVramGB) { rec = g; break; }
      }

      document.getElementById('vr-params-val').textContent = pB + 'B';
      document.getElementById('vr-ctx-val').textContent = ctxK + 'K';
      document.getElementById('vr-conc-val').textContent = conc + ' users';
      document.getElementById('vr-total').textContent = totalGB.toFixed(1) + ' GB';
      document.getElementById('vr-breakdown').textContent = 'Weights ' + weightsGB.toFixed(1) + 'G · KV ' + kvGB.toFixed(1) + 'G · Runtime ' + overheadGB.toFixed(1) + 'G';
      document.getElementById('vr-gpu').textContent = rec.name;
      document.getElementById('vr-gpu-cost').textContent = '$' + rec.hourlyUsd.toFixed(2) + '/hr · ' + fmtUsd(rec.monthly24x7Usd) + '/mo (24/7)';
    };
    [paramsEl, quantEl, ctxEl, concEl].forEach((e) => e && e.addEventListener('input', run));
    run();
  }

  if (calcType === 'breakeven') {
    const apiPrice = document.getElementById('be-api');
    const gpuHr = document.getElementById('be-gpu-hr');
    const hrs = document.getElementById('be-hrs');
    const vol = document.getElementById('be-vol');

    const run = () => {
      const p = Number(apiPrice.value);
      const g = Number(gpuHr.value);
      const h = Number(hrs.value);
      const mPerDay = Number(vol.value);

      const gpuMonth = g * h * 30;
      const apiMonth = p * mPerDay * 30;
      const beMPerDay = p > 0 ? gpuMonth / (p * 30) : 0;

      document.getElementById('be-api-val').textContent = '$' + p.toFixed(2) + '/1M';
      document.getElementById('be-gpu-hr-val').textContent = '$' + g.toFixed(2) + '/hr';
      document.getElementById('be-hrs-val').textContent = h + ' hr/day';
      document.getElementById('be-vol-val').textContent = mPerDay + 'M tok/day';

      document.getElementById('be-api-mo').textContent = fmtUsd(apiMonth);
      document.getElementById('be-gpu-mo').textContent = fmtUsd(gpuMonth);
      document.getElementById('be-threshold').textContent = beMPerDay.toFixed(1) + 'M/day';
      const verdictEl = document.getElementById('be-verdict');
      if (apiMonth > gpuMonth) {
        verdictEl.textContent = 'Self-hosting saves ' + fmtUsd(apiMonth - gpuMonth) + '/mo (' + Math.round((1 - gpuMonth / apiMonth) * 100) + '% lower).';
        verdictEl.className = 'text-signal';
      } else {
        verdictEl.textContent = 'Managed API saves ' + fmtUsd(gpuMonth - apiMonth) + '/mo until traffic exceeds ' + beMPerDay.toFixed(1) + 'M tokens/day.';
        verdictEl.className = 'text-warn';
      }
    };
    [apiPrice, gpuHr, hrs, vol].forEach((e) => e && e.addEventListener('input', run));
    run();
  }

  if (calcType === 'caching' && Array.isArray(PAGE_DATA.calcModels)) {
    const models = PAGE_DATA.calcModels;
    const sel = document.getElementById('pc-model');
    const rpd = document.getElementById('pc-rpd');
    const prefix = document.getElementById('pc-prefix');
    const variable = document.getElementById('pc-var');
    const hit = document.getElementById('pc-hit');
    const batchPct = document.getElementById('pc-batch');

    const run = () => {
      const m = models.find((x) => x.slug === sel.value) || models[0];
      const reqDay = Number(rpd.value);
      const totalIn = Number(prefix.value) + Number(variable.value);
      const effCachePct = (Number(prefix.value) / Math.max(totalIn, 1)) * Number(hit.value);
      const bFrac = Number(batchPct.value) / 100;

      const baseline = calcMonthlyCost(m, reqDay, totalIn, 400, 0, false);
      const syncOpt = calcMonthlyCost(m, reqDay, totalIn, 400, effCachePct, false);
      const batchOpt = calcMonthlyCost(m, reqDay, totalIn, 400, effCachePct, true);
      const optimized = syncOpt * (1 - bFrac) + batchOpt * bFrac;
      const saved = Math.max(0, baseline - optimized);

      document.getElementById('pc-rpd-val').textContent = fmtNum(reqDay) + '/day';
      document.getElementById('pc-prefix-val').textContent = fmtNum(prefix.value) + ' tok';
      document.getElementById('pc-var-val').textContent = fmtNum(variable.value) + ' tok';
      document.getElementById('pc-hit-val').textContent = hit.value + '%';
      document.getElementById('pc-batch-val').textContent = batchPct.value + '%';

      document.getElementById('pc-base').textContent = fmtUsd(baseline);
      document.getElementById('pc-opt').textContent = fmtUsd(optimized);
      document.getElementById('pc-save').textContent = fmtUsd(saved) + '/mo';
      document.getElementById('pc-pct').textContent = baseline > 0 ? Math.round((saved / baseline) * 100) + '% bill reduction (' + fmtUsd(saved * 12) + '/yr)' : '0%';
    };
    [sel, rpd, prefix, variable, hit, batchPct].forEach((e) => e && e.addEventListener('input', run));
    run();
  }

  if (calcType === 'vision' && Array.isArray(PAGE_DATA.calcModels)) {
    const models = PAGE_DATA.calcModels;
    const imgs = document.getElementById('vis-imgs');
    const res = document.getElementById('vis-res');
    const pdfs = document.getElementById('vis-pdfs');
    const outTok = document.getElementById('vis-out');
    const bars = document.getElementById('vis-bars');

    const imgTokMap = { '512': 255, '1024': 765, '2048': 1445 };
    const run = () => {
      const iDay = Number(imgs.value);
      const pDay = Number(pdfs.value);
      const tPerImg = imgTokMap[res.value] || 765;
      const unitsDay = iDay + pDay;
      const avgIn = unitsDay > 0 ? ((iDay * tPerImg + pDay * 1600) / unitsDay) : 0;

      document.getElementById('vis-imgs-val').textContent = fmtNum(iDay) + '/day';
      document.getElementById('vis-pdfs-val').textContent = fmtNum(pDay) + '/day';
      document.getElementById('vis-out-val').textContent = outTok.value + ' tok';

      const rows = models.map((m) => ({
        ...m,
        cost: calcMonthlyCost(m, Math.max(unitsDay, 1), avgIn, Number(outTok.value), 0, false),
      })).sort((a, b) => a.cost - b.cost);
      const maxC = Math.max(...rows.map((r) => r.cost), 0.01);
      bars.innerHTML = rows.slice(0, 8).map((r, i) => {
        const pct = Math.max(4, Math.round((r.cost / maxC) * 100));
        return '<div class="bar-item' + (i === 0 ? ' winner' : '') + '">'
          + '<div class="bar-top"><span class="bar-name"><a href="' + u('/models/' + safeSlug(r.slug) + '/') + '">' + esc(r.shortName) + '</a></span>'
          + '<span class="bar-cost">' + fmtUsd(r.cost) + '/mo</span></div>'
          + '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div>'
          + '</div>';
      }).join('');
    };
    [imgs, res, pdfs, outTok].forEach((e) => e && e.addEventListener('input', run));
    run();
  }

  if (calcType === 'vps') {
    const execs = document.getElementById('vps-execs');
    const avgNodes = document.getElementById('vps-nodes');
    const run = () => {
      const ex = Number(execs.value);
      const tasks = ex * Number(avgNodes.value);

      const n8nCloud = ex <= 2500 ? 24 : ex <= 10000 ? 60 : ex <= 50000 ? 150 : 150 + Math.ceil((ex - 50000) / 25000) * 65;
      const zapier = tasks <= 750 ? 29.99 : tasks <= 2000 ? 49 : tasks <= 10000 ? 129 : tasks <= 50000 ? 399 : 599 + Math.ceil((tasks - 50000) / 50000) * 200;
      const vps = ex <= 50000 ? 6.99 : ex <= 250000 ? 10.99 : 19.99;
      const tier = ex <= 50000 ? 'KVM 2 (4GB–8GB RAM)' : ex <= 250000 ? 'KVM 4 (16GB RAM)' : 'KVM 8 (32GB RAM)';

      document.getElementById('vps-execs-val').textContent = fmtNum(ex) + '/mo';
      document.getElementById('vps-nodes-val').textContent = avgNodes.value + ' steps';
      document.getElementById('vps-zapier').textContent = fmtUsd(zapier);
      document.getElementById('vps-n8n').textContent = fmtUsd(n8nCloud);
      document.getElementById('vps-self').textContent = fmtUsd(vps);
      document.getElementById('vps-tier').textContent = tier + ' · Save ' + fmtUsd(Math.max(0, zapier - vps)) + '/mo vs Zapier';
    };
    [execs, avgNodes].forEach((e) => e && e.addEventListener('input', run));
    run();
  }

  if (calcType === 'saas' && Array.isArray(PAGE_DATA.calcModels)) {
    const models = PAGE_DATA.calcModels;
    const sel = document.getElementById('sm-model');
    const price = document.getElementById('sm-price');
    const users = document.getElementById('sm-users');
    const qDay = document.getElementById('sm-qday');
    const tokQ = document.getElementById('sm-tok');
    const stripe = document.getElementById('sm-stripe');

    const run = () => {
      const m = models.find((x) => x.slug === sel.value) || models[0];
      const p = Number(price.value);
      const uCount = Number(users.value);
      const q = Number(qDay.value);
      const t = Number(tokQ.value);
      const feePct = Number(stripe.value) / 100;

      const revenue = p * uCount;
      const paymentFees = revenue * feePct + uCount * 0.30;
      const aiCogs = calcMonthlyCost(m, uCount * q, Math.round(t * 0.7), Math.round(t * 0.3), 25, false);
      const net = revenue - paymentFees - aiCogs;
      const margin = revenue > 0 ? (net / revenue) * 100 : 0;
      const aiPerUser = aiCogs / Math.max(uCount, 1);

      document.getElementById('sm-price-val').textContent = '$' + p + '/mo';
      document.getElementById('sm-users-val').textContent = fmtNum(uCount);
      document.getElementById('sm-qday-val').textContent = q + '/day';
      document.getElementById('sm-tok-val').textContent = fmtNum(t) + ' tok';
      document.getElementById('sm-stripe-val').textContent = Number(stripe.value).toFixed(1) + '%';

      document.getElementById('sm-rev').textContent = fmtUsd(revenue);
      document.getElementById('sm-cogs').textContent = fmtUsd(aiCogs);
      document.getElementById('sm-margin').textContent = margin.toFixed(1) + '%';
      document.getElementById('sm-sub').textContent = 'AI cost ' + fmtUsd(aiPerUser) + '/user/mo · Net ' + fmtUsd(net) + '/mo';
      const box = document.getElementById('sm-margin-box');
      if (box) {
        box.className = 'result-box ' + (margin >= 70 ? 'highlight' : 'warn');
      }
    };
    [sel, price, users, qDay, tokQ, stripe].forEach((e) => e && e.addEventListener('input', run));
    run();
  }
})();
`;
