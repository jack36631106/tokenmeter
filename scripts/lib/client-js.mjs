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
    if (n === 0) return '$0.00';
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

  async function copyText(str, okMsg = 'Copied to clipboard') {
    try {
      await navigator.clipboard.writeText(String(str ?? ''));
      showToast(okMsg);
    } catch {
      showToast('Copy failed — select manually');
    }
  }

  function estimateTokens(text) {
    const s = String(text || '');
    if (!s.trim()) return { chars: 0, words: 0, tokens: 0 };
    const chars = s.length;
    const cjk = (s.match(/[\\u3040-\\u30ff\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff\\uac00-\\ud7af]/g) || []).length;
    const codePunc = (s.match(/[{}\\[\\]()<>:;,"'\\x60~=+\\-*\\/\\\\|&^%$#@!?]/g) || []).length;
    const numbers = (s.match(/\\d+/g) || []).length;
    const stripped = s
      .replace(/[\\u3040-\\u30ff\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff\\uac00-\\ud7af]/g, ' ')
      .replace(/[{}\\[\\]()<>:;,"'\\x60~=+\\-*\\/\\\\|&^%$#@!?]/g, ' ')
      .replace(/\\d+/g, ' ');
    const words = stripped.trim() ? stripped.trim().split(/\\s+/).length : 0;
    const tokens = Math.max(1, Math.round(words * 1.3 + cjk * 1.15 + codePunc * 0.55 + numbers * 0.9));
    return { chars, words: (s.trim().match(/\\S+/g) || []).length, tokens };
  }

  function calcMonthlyCost(m, reqPerDay, inTok, outTok, cacheHitPct, useBatch) {
    const monthReqs = reqPerDay * 30;
    const totalInM = (monthReqs * inTok) / 1e6;
    const totalOutM = (monthReqs * outTok) / 1e6;
    const hit = Math.max(0, Math.min(0.95, cacheHitPct / 100));

    let inPrice = Number(m.inputPer1M || 0);
    let outPrice = Number(m.outputPer1M || 0);
    if (useBatch && m.batchInputPer1M && m.batchOutputPer1M) {
      inPrice = Number(m.batchInputPer1M);
      outPrice = Number(m.batchOutputPer1M);
    }

    const cachePrice = m.cacheReadPer1M !== null && m.cacheReadPer1M !== undefined
      ? Math.min(Number(m.cacheReadPer1M), inPrice)
      : inPrice * 0.5;

    const effInCost = totalInM * ((1 - hit) * inPrice + hit * cachePrice);
    const effOutCost = totalOutM * outPrice;
    return effInCost + effOutCost;
  }

  function calcWorkloadMonthly(m, tasksPerDay, turns, baseInTok, outTok, cacheHitPct, useBatch) {
    const t = Math.max(1, Number(turns || 1));
    if (t <= 1) {
      return calcMonthlyCost(m, tasksPerDay, baseInTok, outTok, cacheHitPct, useBatch);
    }
    const avgInPerTurn = baseInTok + ((t - 1) / 2) * (outTok + 250);
    const totalCallsPerDay = tasksPerDay * t;
    return calcMonthlyCost(m, totalCallsPerDay, avgInPerTurn, outTok, cacheHitPct, useBatch);
  }

  function readIntParam(params, key, min, max) {
    const raw = params.get(key);
    if (raw === null || raw === '') return null;
    const n = Number(raw);
    if (!Number.isFinite(n)) return null;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function writeParams(entries) {
    try {
      const url = new URL(window.location.href);
      for (const [k, v] of Object.entries(entries)) {
        if (v === null || v === undefined || v === '') url.searchParams.delete(k);
        else url.searchParams.set(k, String(v));
      }
      window.history.replaceState({}, '', url);
      return url.toString();
    } catch {
      return window.location.href;
    }
  }

  function reorderRows(container, orderedRows) {
    if (typeof container.moveBefore === 'function') {
      for (const row of orderedRows) container.moveBefore(row, null);
    } else {
      const frag = document.createDocumentFragment();
      for (const row of orderedRows) frag.appendChild(row);
      container.appendChild(frag);
    }
  }

  // Light-only site: purge any legacy theme preference
  delete document.documentElement.dataset.theme;
  try { localStorage.removeItem('tm-theme'); } catch { /* ignore storage errors */ }

  // Mobile menu
  const menuBtn = document.querySelector('[data-menu-toggle]');
  const navLinks = document.querySelector('[data-nav-links]');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Copy buttons (target element or raw data-copy-text)
  document.addEventListener('click', (e) => {
    const btnText = e.target.closest('[data-copy-text]');
    if (btnText) {
      copyText(btnText.dataset.copyText || '', 'Copied ID to clipboard');
      return;
    }
    const btn = e.target.closest('[data-copy-target]');
    if (!btn) return;
    const target = document.getElementById(btn.dataset.copyTarget);
    if (!target) return;
    copyText(target.textContent || '', 'Copied to clipboard');
  });

  // Global Compare Basket state (used by both Leaderboard & Pareto chart on homepage)
  let compareTrayApi = null;

  // Shared honest engineering guidance by monthly spend threshold
  function guidanceHtml(monthly, label) {
    if (!Number.isFinite(monthly) || monthly <= 0) return '';
    if (monthly < 40) {
      return '<strong>Next step (' + esc(label) + ' ' + fmtUsd(monthly) + '/mo):</strong> Stay on a single API and one SDK call. Routing adds a moving part that is not worth maintaining below $40/mo unless you need a hard USD cap against runaway loops.';
    }
    if (monthly <= 500) {
      return '<strong>Next step (' + esc(label) + ' ' + fmtUsd(monthly) + '/mo):</strong> Export a 24-hour CSV or JSONL log and check how many calls hit frontier models for simple JSON or classification work. <a href="' + u('/pro-kit/#log-auditor') + '">Run the 20-row log audit</a>.';
    }
    return '<strong>Next step (' + esc(label) + ' ' + fmtUsd(monthly) + '/mo):</strong> At this run-rate, move routine turns onto a sub-$0.30/1M tier, enforce prefix caching above 1,024 tokens, and add a local USD cap. Also check <a href="' + u('/calculators/api-vs-self-hosted-break-even/') + '">GPU break-even</a>.';
  }

  // Native <dialog> close buttons & closedBy backdrop click fallback
  document.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('[data-close-dialog]');
    if (!closeBtn) return;
    closeBtn.closest('dialog')?.close();
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e, dlg) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dlg) => {
      let downOutside = false;
      dlg.addEventListener('pointerdown', (e) => { downOutside = isOutside(e, dlg); });
      dlg.addEventListener('pointerup', (e) => { if (downOutside && isOutside(e, dlg)) dlg.close(); });
    });
  }

  // Global Gated Routing Policy & Report Modal
  const gateDialog = document.getElementById('tm-gate-dialog');
  const gateSummary = document.getElementById('tm-gate-summary');
  const gateConfig = document.getElementById('tm-gate-config');
  const gateCopyBasic = document.getElementById('tm-gate-copy-basic');
  let gateBasicText = '';

  function openGateModal(opts) {
    if (!gateDialog || !gateSummary || !gateConfig) return;
    const baseName = opts.baselineName || 'primary model';
    const fastName = opts.fastName || 'fast tier';
    const baseId = opts.baselineId || opts.baselineSlug || 'openai/gpt-6.3-astra';
    const fastId = opts.fastId || opts.fastSlug || 'deepseek/deepseek-v4.1-flash-1214';
    const splitPct = Number.isFinite(opts.splitPct) ? opts.splitPct : 60;
    const saved = Math.max(0, Number(opts.monthlyBase || 0) - Number(opts.monthlyRouted || 0));

    gateSummary.innerHTML = '<strong>' + esc(opts.title || '2-tier routing estimate') + ':</strong> '
      + 'Keeping 100% of this workload on <strong>' + esc(baseName) + '</strong> costs <strong>' + fmtUsd(opts.monthlyBase || 0) + '/mo</strong>. '
      + 'Routing ' + splitPct + '% of routine turns to <strong>' + esc(fastName) + '</strong> drops the estimate to <strong class="text-signal">' + fmtUsd(opts.monthlyRouted || 0) + '/mo</strong>'
      + (saved > 0 ? ' (saving ' + fmtUsd(saved) + '/mo, ' + fmtUsd(saved * 12) + '/yr).' : '.');

    const dailyCap = Math.max(5, Math.ceil(((opts.monthlyRouted || 30) / 30) * 1.3));
    const monthlyCap = Math.max(25, Math.ceil((opts.monthlyRouted || 30) * 1.25));

    gateConfig.textContent = [
      '# 1) Start TokenMeter local proxy (zero npm install)',
      'export OPENROUTER_API_KEY="your-key"',
      'export TOKENMETER_DAILY_BUDGET_USD="' + dailyCap + '"',
      'export TOKENMETER_MONTHLY_BUDGET_USD="' + monthlyCap + '"',
      'node cli/tokenmeter.mjs proxy --port 8787',
      '',
      '# 2) Point any OpenAI SDK at localhost:8787/v1',
      'import OpenAI from "openai";',
      'const client = new OpenAI({ baseURL: "http://127.0.0.1:8787/v1", apiKey: "local" });',
      'const res = await client.chat.completions.create({',
      '  model: "auto", // or tokenmeter/cheap | tokenmeter/coding | tokenmeter/frontier',
      '  messages: [{ role: "user", content: "Classify ticket: refund request" }],',
      '});',
      '',
      '# Routine turns target fast tier (' + fastName + ') · hard turns stay on ' + baseName,
    ].join('\\n');

    gateBasicText = (opts.summaryLines || [
      'TokenMeter 2-tier estimate',
      'Single model (' + baseName + '): ' + fmtUsd(opts.monthlyBase || 0) + '/mo',
      'With ' + splitPct + '% routed to ' + fastName + ': ' + fmtUsd(opts.monthlyRouted || 0) + '/mo (saves ' + fmtUsd(saved) + '/mo)',
      'Link: ' + window.location.href,
    ]).join('\\n');

    if (!gateDialog.open) gateDialog.showModal();
  }

  if (gateCopyBasic) {
    gateCopyBasic.addEventListener('click', () => copyText(gateBasicText, 'Basic summary copied'));
  }

  // Global Ctrl+K / Cmd+K Quick-Jump Dialog
  const qjDialog = document.getElementById('tm-quick-dialog');
  const qjInput = document.getElementById('tm-qj-input');
  const qjResults = document.getElementById('tm-qj-results');
  if (qjDialog && qjInput && qjResults) {
    const STATIC_ITEMS = [
      { label: 'Model directory & 4 defaults', sub: '/models/', href: u('/models/'), q: 'models directory defaults shortlist list' },
      { label: 'Compare 2 or 3 models', sub: '/compare/', href: u('/compare/'), q: 'compare side by side matrix diff' },
      { label: '20-row CSV/JSONL log auditor', sub: '/pro-kit/#log-auditor', href: u('/pro-kit/#log-auditor'), q: 'audit log csv jsonl wasted spend router' },
      { label: 'Prompt token counter & agent loop', sub: 'Calculator', href: u('/calculators/prompt-token-counter-agent-cost/'), q: 'prompt token counter agent loop cache 1024' },
      { label: 'RAG chatbot cost', sub: 'Calculator', href: u('/calculators/rag-chatbot-cost/'), q: 'rag chatbot chunks support' },
      { label: 'AI coding agent cost', sub: 'Calculator', href: u('/calculators/ai-coding-agent-cost/'), q: 'coding agent cursor claude code' },
      { label: 'VRAM & GPU sizer (Dense & MoE)', sub: 'Calculator', href: u('/calculators/llm-vram-gpu-calculator/'), q: 'vram gpu quantization moe deepseek fp8 q4' },
      { label: 'API vs self-hosted break-even', sub: 'Calculator', href: u('/calculators/api-vs-self-hosted-break-even/'), q: 'break even self host gpu api' },
      { label: 'Prompt caching & batch savings', sub: 'Calculator', href: u('/calculators/prompt-caching-batch-savings/'), q: 'prompt cache batch discount' },
      { label: 'Vision & PDF OCR cost', sub: 'Calculator', href: u('/calculators/multimodal-vision-token-cost/'), q: 'vision pdf ocr image multimodal' },
      { label: 'n8n / Dify self-hosted VPS', sub: 'Calculator', href: u('/calculators/n8n-dify-self-hosted-vps/'), q: 'n8n dify zapier vps docker' },
      { label: 'SaaS AI gross margin', sub: 'Calculator', href: u('/calculators/saas-ai-margin-calculator/'), q: 'saas margin unit economics stripe' },
      { label: 'Setup docs & proxy guide', sub: '/docs/', href: u('/docs/'), q: 'docs setup proxy localhost 8787 docker' },
    ];
    let qjIndex = [...STATIC_ITEMS];
    let qjLoaded = false;
    let qjActive = 0;

    const loadModelIndex = async () => {
      if (qjLoaded) return;
      qjLoaded = true;
      try {
        const res = await fetch(u('/api/models.json'));
        if (!res.ok) return;
        const data = await res.json();
        const extra = (data.models || []).slice(0, 140).map((m) => {
          const short = String(m.name || m.id).includes(': ') ? String(m.name).split(': ').slice(1).join(': ') : String(m.name || m.id);
          return {
            label: short,
            sub: '$' + m.blendedPer1M + '/1M · ' + fmtCtx(m.contextLength),
            href: u('/models/' + safeSlug(m.slug) + '/'),
            q: (m.name + ' ' + m.id + ' ' + m.provider).toLowerCase(),
          };
        });
        qjIndex = [...STATIC_ITEMS, ...extra];
        renderQj(qjInput.value);
      } catch { /* stay on static items */ }
    };

    const renderQj = (rawQuery) => {
      const q = String(rawQuery || '').trim().toLowerCase();
      const hits = (q ? qjIndex.filter((it) => it.q.includes(q) || it.label.toLowerCase().includes(q)) : qjIndex).slice(0, 12);
      qjActive = 0;
      if (hits.length === 0) {
        qjResults.innerHTML = '<p class="qj-empty">No matching model or tool. Try "opus", "deepseek", "vram", or "audit".</p>';
        return;
      }
      qjResults.innerHTML = hits.map((it, idx) => '<a class="qj-item" role="option" aria-selected="' + (idx === 0 ? 'true' : 'false') + '" href="' + esc(it.href) + '">'
        + '<span>' + esc(it.label) + '</span>'
        + '<span class="qj-item-sub">' + esc(it.sub) + '</span>'
        + '</a>').join('');
    };

    const openQuickJump = () => {
      qjInput.value = '';
      renderQj('');
      if (!qjDialog.open) qjDialog.showModal();
      loadModelIndex();
      qjInput.focus();
    };

    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-open-quickjump]')) openQuickJump();
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openQuickJump();
      }
    });

    qjInput.addEventListener('input', () => renderQj(qjInput.value));
    qjInput.addEventListener('keydown', (e) => {
      const items = Array.from(qjResults.querySelectorAll('.qj-item'));
      if (items.length === 0) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        qjActive = (qjActive + 1) % items.length;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        qjActive = (qjActive - 1 + items.length) % items.length;
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const target = items[qjActive];
        if (target && target.href) window.location.href = target.href;
        return;
      } else {
        return;
      }
      items.forEach((el, idx) => {
        el.setAttribute('aria-selected', idx === qjActive ? 'true' : 'false');
        if (idx === qjActive) el.scrollIntoView({ block: 'nearest' });
      });
    });
  }

  // 1) HOMEPAGE HERO MULTI-MODEL CALCULATOR
  const heroCalc = document.getElementById('hero-calc');
  if (heroCalc && Array.isArray(PAGE_DATA.heroModels)) {
    const models = PAGE_DATA.heroModels;
    const rpd = document.getElementById('hc-rpd');
    const turns = document.getElementById('hc-turns');
    const inT = document.getElementById('hc-in');
    const outT = document.getElementById('hc-out');
    const cache = document.getElementById('hc-cache');
    const splitEl = document.getElementById('hc-split');
    const batch = document.getElementById('hc-batch');
    const barsEl = document.getElementById('hc-bars');
    const summaryEl = document.getElementById('hc-summary');
    const guidanceEl = document.getElementById('hc-guidance');
    const presetBtns = Array.from(heroCalc.querySelectorAll('[data-preset]'));
    const unitBtns = Array.from(heroCalc.querySelectorAll('[data-unit]'));
    const promptText = document.getElementById('hc-prompt-text');
    const promptStats = document.getElementById('hc-prompt-stats');
    const applyTokBtn = document.getElementById('hc-apply-tokens');
    const shareBtn = document.getElementById('hc-share-btn');
    const exportGateBtn = document.getElementById('hc-export-gate');

    const logSteps = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];
    const PRESETS = {
      chat: { rpdIdx: 6, turns: 1, inTok: 1500, outTok: 500, cache: 30, batch: false },
      rag: { rpdIdx: 5, turns: 3, inTok: 4000, outTok: 400, cache: 45, batch: false },
      agent: { rpdIdx: 4, turns: 8, inTok: 8000, outTok: 600, cache: 80, batch: false },
      batch: { rpdIdx: 7, turns: 1, inTok: 2000, outTok: 350, cache: 20, batch: true },
    };

    let activeUnit = 'monthly';
    let lastRows = [];
    let lastMeta = {};

    // Restore state from URL query params
    const initParams = new URLSearchParams(window.location.search);
    const pRpd = readIntParam(initParams, 'rpd', 0, logSteps.length - 1);
    const pTurns = readIntParam(initParams, 'turns', 1, 20);
    const pIn = readIntParam(initParams, 'in', 100, 50000);
    const pOut = readIntParam(initParams, 'out', 50, 10000);
    const pCache = readIntParam(initParams, 'cache', 0, 95);
    if (pRpd !== null) rpd.value = String(pRpd);
    if (pTurns !== null && turns) turns.value = String(pTurns);
    if (pIn !== null) inT.value = String(pIn);
    if (pOut !== null) outT.value = String(pOut);
    if (pCache !== null) cache.value = String(pCache);
    if (initParams.get('batch') === '1' && batch) batch.checked = true;
    const pUnit = initParams.get('unit');
    if (pUnit === 'monthly' || pUnit === 'per1k' || pUnit === 'perDollar') {
      activeUnit = pUnit;
      unitBtns.forEach((b) => b.classList.toggle('active', b.dataset.unit === activeUnit));
    }

    const formatHeroMetric = (monthly, monthTasks) => {
      if (activeUnit === 'per1k') {
        const per1k = monthTasks > 0 ? (monthly / monthTasks) * 1000 : 0;
        return fmtUsd(per1k) + '/1K';
      }
      if (activeUnit === 'perDollar') {
        const perTask = monthTasks > 0 ? monthly / monthTasks : 0;
        const count = perTask > 0 ? 1 / perTask : 0;
        return (count >= 1000 ? Math.round(count).toLocaleString('en-US') : Math.round(count)) + ' tasks/$1';
      }
      return fmtUsd(monthly) + '/mo';
    };

    const renderHero = () => {
      const reqDay = logSteps[Number(rpd.value)] || 10000;
      const numTurns = Number(turns ? turns.value : 1);
      const inTok = Number(inT.value);
      const outTok = Number(outT.value);
      const cachePct = Number(cache.value);
      const splitPct = Number(splitEl ? splitEl.value : 60);
      const isBatch = Boolean(batch.checked);
      const monthTasks = reqDay * 30;

      document.getElementById('hc-rpd-val').textContent = fmtNum(reqDay) + '/day';
      if (turns) document.getElementById('hc-turns-val').textContent = numTurns + (numTurns === 1 ? ' turn' : ' turns');
      document.getElementById('hc-in-val').textContent = fmtNum(inTok) + ' tok';
      document.getElementById('hc-out-val').textContent = fmtNum(outTok) + ' tok';
      document.getElementById('hc-cache-val').textContent = cachePct + '%';
      if (splitEl) document.getElementById('hc-split-val').textContent = splitPct + '%';

      const rows = models.map((m) => {
        const monthly = calcWorkloadMonthly(m, reqDay, numTurns, inTok, outTok, cachePct, isBatch);
        const uncached = calcWorkloadMonthly(m, reqDay, numTurns, inTok, outTok, 0, isBatch);
        return { ...m, monthly, uncached };
      }).sort((a, b) => a.monthly - b.monthly);

      const cheapest = rows[0];
      const priciest = rows[rows.length - 1];
      const frontierRef = [...rows].sort((a, b) => (b.intelligenceIndex ?? 0) - (a.intelligenceIndex ?? 0) || b.monthly - a.monthly)[0] || priciest;
      const routedMonthly = frontierRef.monthly * (1 - splitPct / 100) + cheapest.monthly * (splitPct / 100);
      const routingSaved = Math.max(0, frontierRef.monthly - routedMonthly);

      lastRows = rows;
      lastMeta = { reqDay, numTurns, inTok, outTok, cachePct, splitPct, isBatch, cheapest, frontierRef, routedMonthly, routingSaved };

      const maxCost = Math.max(...rows.map((r) => r.monthly), 0.01);
      const savingsPct = frontierRef.monthly > 0 ? Math.min(99, Math.round((routingSaved / frontierRef.monthly) * 100)) : 0;

      if (summaryEl) {
        const avgIn = numTurns > 1 ? inTok + ((numTurns - 1) / 2) * (outTok + 250) : inTok;
        const monthlyM = ((monthTasks * numTurns * (avgIn + outTok)) / 1e6).toFixed(1);
        const turnNote = numTurns > 1 ? ' across ' + numTurns + '-turn loops' : '';
        summaryEl.innerHTML = 'Single-model ceiling on <strong>' + esc(frontierRef.shortName) + '</strong>: <strong>' + esc(formatHeroMetric(frontierRef.monthly, monthTasks)) + '</strong> (' + fmtNum(monthlyM) + 'M tok/mo' + turnNote + '). Routing ' + splitPct + '% of routine turns to <strong>' + esc(cheapest.shortName) + '</strong> drops this to <strong class="text-signal">' + esc(formatHeroMetric(routedMonthly, monthTasks)) + '</strong> (' + savingsPct + '% lower, ' + fmtUsd(routingSaved) + '/mo saved).';
      }
      if (guidanceEl) {
        guidanceEl.innerHTML = guidanceHtml(frontierRef.monthly, frontierRef.shortName);
      }

      barsEl.innerHTML = rows.map((r, i) => {
        const pct = Math.max(3, Math.round((r.monthly / maxCost) * 100));
        const intel = r.intelligenceIndex ? 'Intel ' + r.intelligenceIndex : (r.isOpenWeight ? 'Open-weight' : r.provider);
        const batchBadge = isBatch && r.batchInputPer1M ? ' · Batch' : '';
        const cacheNote = numTurns > 1 && cachePct > 0 && r.uncached > r.monthly
          ? ' · Cache saves ' + fmtUsd(r.uncached - r.monthly)
          : '';
        return '<div class="bar-item' + (i === 0 ? ' winner' : '') + '">'
          + '<div class="bar-top">'
          + '<span class="bar-name"><a href="' + u('/models/' + safeSlug(r.slug) + '/') + '">' + esc(r.shortName) + '</a></span>'
          + '<span class="bar-cost">' + esc(formatHeroMetric(r.monthly, monthTasks)) + '</span>'
          + '</div>'
          + '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div>'
          + '<div class="bar-meta"><span>' + esc(r.provider) + ' · ' + esc(intel) + batchBadge + esc(cacheNote) + '</span><span>' + fmtUsd(r.monthly * 12) + '/yr · ' + fmtCtx(r.contextLength) + ' ctx</span></div>'
          + '</div>';
      }).join('');
    };

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = PRESETS[btn.dataset.preset];
        if (!p) return;
        presetBtns.forEach((b) => b.classList.toggle('active', b === btn));
        rpd.value = String(p.rpdIdx);
        if (turns) turns.value = String(p.turns);
        inT.value = String(p.inTok);
        outT.value = String(p.outTok);
        cache.value = String(p.cache);
        batch.checked = p.batch;
        renderHero();
      });
    });

    unitBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeUnit = btn.dataset.unit || 'monthly';
        unitBtns.forEach((b) => b.classList.toggle('active', b === btn));
        renderHero();
      });
    });

    if (promptText && promptStats) {
      let lastTok = 0;
      const updatePromptStats = () => {
        const est = estimateTokens(promptText.value);
        lastTok = est.tokens;
        const cacheTag = est.tokens >= 1024 ? ' · Cache eligible' : (est.tokens > 0 ? ' · Below 1,024 cache min' : '');
        promptStats.textContent = fmtNum(est.tokens) + ' tok · ' + fmtNum(est.chars) + ' chars' + cacheTag;
      };
      promptText.addEventListener('input', updatePromptStats);
      if (applyTokBtn) {
        applyTokBtn.addEventListener('click', () => {
          if (lastTok <= 0) {
            showToast('Paste a prompt first to measure tokens.');
            return;
          }
          const clamped = Math.min(50000, Math.max(100, Math.round(lastTok / 100) * 100));
          inT.value = String(clamped);
          presetBtns.forEach((b) => b.classList.remove('active'));
          renderHero();
          showToast('Applied ' + fmtNum(clamped) + ' base input tokens');
        });
      }
    }

    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        const shareUrl = writeParams({
          rpd: rpd.value,
          turns: turns ? turns.value : 1,
          in: inT.value,
          out: outT.value,
          cache: cache.value,
          batch: batch.checked ? '1' : '',
          unit: activeUnit === 'monthly' ? '' : activeUnit,
        });
        copyText(shareUrl, 'Share link copied');
      });
    }

    if (exportGateBtn) {
      exportGateBtn.addEventListener('click', () => {
        if (!lastMeta.frontierRef || !lastMeta.cheapest) return;
        openGateModal({
          title: 'Homepage 2-tier routing plan',
          baselineName: lastMeta.frontierRef.shortName,
          baselineSlug: lastMeta.frontierRef.slug,
          fastName: lastMeta.cheapest.shortName,
          fastSlug: lastMeta.cheapest.slug,
          monthlyBase: lastMeta.frontierRef.monthly,
          monthlyRouted: lastMeta.routedMonthly,
          splitPct: lastMeta.splitPct,
        });
      });
    }

    [rpd, turns, inT, outT, cache, splitEl, batch].forEach((el) => {
      if (!el) return;
      el.addEventListener('input', () => {
        if (el !== batch) presetBtns.forEach((b) => b.classList.remove('active'));
        renderHero();
      });
    });
    renderHero();
  }

  // 2) PARETO VALUE FRONTIER SVG CHART
  const paretoWrap = document.getElementById('pareto-svg-wrap');
  const paretoReadout = document.getElementById('pareto-readout');
  if (paretoWrap && Array.isArray(PAGE_DATA.paretoModels)) {
    const allPareto = PAGE_DATA.paretoModels;
    const metricBtns = Array.from(document.querySelectorAll('[data-pareto-metric]'));
    const scopeBtns = Array.from(document.querySelectorAll('[data-pareto-scope]'));
    let activeMetric = 'intel';
    let activeScope = 'all';
    let activeSlug = '';

    const metricLabel = {
      intel: 'Intelligence Index',
      coding: 'Coding Agent Index',
      elo: 'Design Arena Elo',
    };

    const showNodeReadout = (m) => {
      if (!m || !paretoReadout) return;
      activeSlug = m.slug;
      paretoWrap.querySelectorAll('.pareto-node').forEach((g) => {
        g.classList.toggle('is-active', g.dataset.paretoSlug === m.slug);
      });
      const val = m[activeMetric];
      const tag = m.isOpenWeight ? ' · Open-weight' : '';
      const toolTag = m.hasTools ? ' · Tool calling' : '';
      paretoReadout.innerHTML = '<span><strong>' + esc(m.shortName) + '</strong> (' + esc(m.provider) + tag + toolTag + ') · ' + esc(metricLabel[activeMetric]) + ': <strong>' + esc(val) + '</strong> · Blended: <strong>$' + m.blendedPer1M + '/1M</strong> · ' + fmtCtx(m.contextLength) + ' ctx</span>'
        + '<span class="util-actions">'
        + '<button class="btn btn-secondary btn-xs" type="button" data-pin-compare="' + esc(m.slug) + '">Pin to compare</button>'
        + '<a class="btn btn-primary btn-xs" href="' + u('/models/' + safeSlug(m.slug) + '/') + '">Inspect model</a>'
        + '</span>';
    };

    const renderPareto = () => {
      const filtered = allPareto.filter((m) => {
        if (m[activeMetric] === null || m[activeMetric] === undefined) return false;
        if (m.blendedPer1M <= 0) return false;
        if (activeScope === 'open' && !m.isOpenWeight) return false;
        if (activeScope === 'tools' && !m.hasTools) return false;
        return true;
      });

      if (filtered.length < 2) {
        paretoWrap.innerHTML = '<p style="color:var(--text-muted);padding:24px 0;margin:0;">Not enough benchmarked models match this filter.</p>';
        if (paretoReadout) paretoReadout.textContent = 'Switch metric or scope to view the value frontier.';
        return;
      }

      const W = 760;
      const H = 300;
      const padL = 52;
      const padR = 24;
      const padT = 22;
      const padB = 42;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      const xMinRaw = Math.max(0.02, Math.min(...filtered.map((m) => m.blendedPer1M)));
      const xMaxRaw = Math.min(40, Math.max(...filtered.map((m) => m.blendedPer1M)));
      const logMin = Math.log10(Math.max(0.02, xMinRaw * 0.8));
      const logMax = Math.log10(Math.max(xMinRaw * 2, xMaxRaw * 1.25));

      const yVals = filtered.map((m) => Number(m[activeMetric]));
      const yMinRaw = Math.min(...yVals);
      const yMaxRaw = Math.max(...yVals);
      const yPad = Math.max(2, (yMaxRaw - yMinRaw) * 0.12);
      const yMin = Math.floor(yMinRaw - yPad);
      const yMax = Math.ceil(yMaxRaw + yPad);

      const xPos = (price) => {
        const clamped = Math.min(Math.pow(10, logMax), Math.max(Math.pow(10, logMin), price));
        return padL + ((Math.log10(clamped) - logMin) / (logMax - logMin)) * plotW;
      };
      const yPos = (val) => padT + (1 - (val - yMin) / Math.max(1, yMax - yMin)) * plotH;

      // Pareto frontier: ascending price, strictly increasing score
      const byPrice = [...filtered].sort((a, b) => a.blendedPer1M - b.blendedPer1M || b[activeMetric] - a[activeMetric]);
      const frontier = [];
      let bestScore = -Infinity;
      for (const m of byPrice) {
        const sc = Number(m[activeMetric]);
        if (sc > bestScore) {
          frontier.push(m);
          bestScore = sc;
        }
      }
      const frontierSet = new Set(frontier.map((m) => m.slug));

      // Grid ticks
      const xTicks = [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 20].filter((t) => Math.log10(t) >= logMin && Math.log10(t) <= logMax);
      const yTicks = [];
      const yStep = Math.max(1, Math.round((yMax - yMin) / 4));
      for (let v = yMin; v <= yMax; v += yStep) yTicks.push(v);

      const gridSvg = [
        ...yTicks.map((v) => '<line class="grid-line" x1="' + padL + '" y1="' + yPos(v).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yPos(v).toFixed(1) + '" />'
          + '<text class="axis-text" x="' + (padL - 8) + '" y="' + (yPos(v) + 4).toFixed(1) + '" text-anchor="end">' + v + '</text>'),
        ...xTicks.map((t) => '<line class="grid-line" x1="' + xPos(t).toFixed(1) + '" y1="' + padT + '" x2="' + xPos(t).toFixed(1) + '" y2="' + (H - padB) + '" />'
          + '<text class="axis-text" x="' + xPos(t).toFixed(1) + '" y="' + (H - padB + 16) + '" text-anchor="middle">$' + (t < 1 ? t.toFixed(t === 0.05 ? 2 : t === 0.25 ? 2 : 1) : t) + '</text>'),
      ].join('');

      const polyPts = frontier.map((m) => xPos(m.blendedPer1M).toFixed(1) + ',' + yPos(m[activeMetric]).toFixed(1)).join(' ');

      // Spread frontier label candidates across the curve and resolve 2D box collisions
      let labelCandidates = frontier;
      if (frontier.length > 7) {
        labelCandidates = [];
        const idxs = [0, 1, 2, 3, 4, 5, 6].map((i) => Math.round((i * (frontier.length - 1)) / 6));
        const used = new Set();
        for (const idx of idxs) {
          if (!used.has(idx)) {
            used.add(idx);
            labelCandidates.push(frontier[idx]);
          }
        }
      }
      // Always prioritize showing the highest-scoring frontier model last/first
      labelCandidates = [...labelCandidates].reverse();

      const placedBoxes = filtered.map((m) => ({
        x1: xPos(m.blendedPer1M) - 6,
        y1: yPos(m[activeMetric]) - 6,
        x2: xPos(m.blendedPer1M) + 6,
        y2: yPos(m[activeMetric]) + 6,
      }));
      const overlaps = (b1, b2) => !(b1.x2 < b2.x1 || b1.x1 > b2.x2 || b1.y2 < b2.y1 || b1.y1 > b2.y2);

      const labelParts = [];
      for (const m of labelCandidates) {
        const cx = xPos(m.blendedPer1M);
        const cy = yPos(m[activeMetric]);
        const shortLbl = m.shortName.length > 17 ? m.shortName.slice(0, 16) + '…' : m.shortName;
        const estW = Math.round(shortLbl.length * 6.3 + 6);
        const estH = 14;
        const offsets = [
          { dx: 10, dy: -8, anchor: 'start' },
          { dx: -10, dy: -8, anchor: 'end' },
          { dx: 10, dy: 14, anchor: 'start' },
          { dx: -10, dy: 14, anchor: 'end' },
          { dx: 10, dy: -22, anchor: 'start' },
          { dx: -10, dy: -22, anchor: 'end' },
          { dx: 10, dy: 28, anchor: 'start' },
          { dx: -10, dy: 28, anchor: 'end' },
        ];
        for (const off of offsets) {
          const lx = cx + off.dx;
          const ly = cy + off.dy;
          const x1 = off.anchor === 'start' ? lx : lx - estW;
          const x2 = x1 + estW;
          const y1 = ly - estH + 3;
          const y2 = ly + 3;
          if (x1 < padL + 2 || x2 > W - padR - 2 || y1 < padT + 2 || y2 > H - padB - 2) continue;
          const box = { x1: x1 - 3, y1: y1 - 2, x2: x2 + 3, y2: y2 + 2 };
          if (placedBoxes.some((pb) => overlaps(box, pb))) continue;
          placedBoxes.push(box);
          const dist = Math.hypot(off.dx, off.dy);
          if (dist > 18) {
            const tx = off.anchor === 'start' ? x1 - 2 : x2 + 2;
            labelParts.push('<line x1="' + cx.toFixed(1) + '" y1="' + cy.toFixed(1) + '" x2="' + tx.toFixed(1) + '" y2="' + (ly - 3).toFixed(1) + '" stroke="var(--border-strong)" stroke-width="0.9" />');
          }
          labelParts.push('<text class="dot-label" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + off.anchor + '">' + esc(shortLbl) + '</text>');
          break;
        }
      }
      const labelSvg = labelParts.join('');

      const nodesSvg = filtered.map((m) => {
        const cx = xPos(m.blendedPer1M).toFixed(1);
        const cy = yPos(m[activeMetric]).toFixed(1);
        const isF = frontierSet.has(m.slug);
        const cls = 'pareto-node' + (isF ? ' is-frontier' : '') + (m.isOpenWeight ? ' is-open' : '') + (m.slug === activeSlug ? ' is-active' : '');
        const r = isF ? 6 : 4.5;
        return '<g class="' + cls + '" tabindex="0" role="button" data-pareto-slug="' + esc(m.slug) + '" aria-label="' + esc(m.shortName + ', ' + metricLabel[activeMetric] + ' ' + m[activeMetric] + ', $' + m.blendedPer1M + ' per 1M tokens') + '">'
          + '<circle class="pareto-dot" cx="' + cx + '" cy="' + cy + '" r="' + r + '" />'
          + '</g>';
      }).join('');

      paretoWrap.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">'
        + gridSvg
        + '<text class="axis-title" x="' + (padL + plotW / 2) + '" y="' + (H - 6) + '" text-anchor="middle">Blended price per 1M tokens (log scale, cheaper is left)</text>'
        + '<text class="axis-title" x="14" y="' + (padT + plotH / 2) + '" text-anchor="middle" transform="rotate(-90 14 ' + (padT + plotH / 2) + ')">' + esc(metricLabel[activeMetric]) + '</text>'
        + (frontier.length > 1 ? '<polyline class="frontier-line" points="' + polyPts + '" />' : '')
        + nodesSvg
        + labelSvg
        + '</svg>';

      const defaultPick = frontier[frontier.length - 1] || filtered[0];
      const keep = filtered.find((m) => m.slug === activeSlug);
      showNodeReadout(keep || defaultPick);
    };

    const bySlug = new Map(allPareto.map((m) => [m.slug, m]));
    paretoWrap.addEventListener('mouseover', (e) => {
      const node = e.target.closest('[data-pareto-slug]');
      if (!node) return;
      showNodeReadout(bySlug.get(node.dataset.paretoSlug));
    });
    paretoWrap.addEventListener('click', (e) => {
      const node = e.target.closest('[data-pareto-slug]');
      if (!node) return;
      showNodeReadout(bySlug.get(node.dataset.paretoSlug));
    });
    paretoWrap.addEventListener('focusin', (e) => {
      const node = e.target.closest('[data-pareto-slug]');
      if (!node) return;
      showNodeReadout(bySlug.get(node.dataset.paretoSlug));
    });
    if (paretoReadout) {
      paretoReadout.addEventListener('click', (e) => {
        const pin = e.target.closest('[data-pin-compare]');
        if (!pin || !compareTrayApi) return;
        compareTrayApi.toggle(pin.dataset.pinCompare, true);
      });
    }

    metricBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeMetric = btn.dataset.paretoMetric || 'intel';
        metricBtns.forEach((b) => b.classList.toggle('active', b === btn));
        renderPareto();
      });
    });
    scopeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeScope = btn.dataset.paretoScope || 'all';
        scopeBtns.forEach((b) => b.classList.toggle('active', b === btn));
        renderPareto();
      });
    });

    renderPareto();
  }

  // 3) HOMEPAGE LEADERBOARD FILTER / SEARCH / SORT + COMPARE BASKET
  const lbTable = document.getElementById('leaderboard-table');
  if (lbTable) {
    const tbody = lbTable.querySelector('tbody');
    const allRows = Array.from(tbody.querySelectorAll('tr'));
    const searchInput = document.getElementById('lb-search');
    const providerSel = document.getElementById('lb-provider');
    const capSel = document.getElementById('lb-cap');
    const tabBtns = Array.from(document.querySelectorAll('[data-lb-filter]'));
    const sortBtns = Array.from(lbTable.querySelectorAll('.th-sort-btn'));
    const countEl = document.getElementById('lb-count');
    const statusEl = document.getElementById('lb-sort-status');
    const tray = document.getElementById('compare-tray');
    const trayChips = document.getElementById('compare-tray-chips');
    const trayClear = document.getElementById('tray-clear-btn');
    const trayMd = document.getElementById('tray-md-btn');
    const trayLink = document.getElementById('tray-compare-link');

    const rowBySlug = new Map(allRows.map((tr) => [tr.dataset.slug, tr]));
    let selectedSlugs = [];
    let activeFilter = 'all';
    let sortKey = 'intel';
    let sortDir = -1;

    const renderTray = () => {
      if (!tray || !trayChips) return;
      allRows.forEach((tr) => {
        const cb = tr.querySelector('[data-cmp-check]');
        if (cb) cb.checked = selectedSlugs.includes(tr.dataset.slug);
      });
      if (selectedSlugs.length === 0) {
        tray.hidden = true;
        return;
      }
      tray.hidden = false;
      trayChips.innerHTML = selectedSlugs.map((slug) => {
        const tr = rowBySlug.get(slug);
        const name = tr ? tr.dataset.name : slug;
        return '<span class="tray-chip">' + esc(name)
          + '<button type="button" data-tray-remove="' + esc(slug) + '" aria-label="Remove ' + esc(name) + '">×</button></span>';
      }).join('');
      if (trayLink) {
        trayLink.href = u('/compare/?models=' + encodeURIComponent(selectedSlugs.join(',')));
        trayLink.textContent = selectedSlugs.length >= 2 ? 'Compare (' + selectedSlugs.length + ')' : 'Select 1 more';
      }
    };

    compareTrayApi = {
      toggle(slug, forceAdd = false) {
        if (!rowBySlug.has(slug)) return;
        const idx = selectedSlugs.indexOf(slug);
        if (idx !== -1) {
          if (forceAdd) {
            showToast('Already pinned in compare basket');
            return;
          }
          selectedSlugs.splice(idx, 1);
        } else {
          if (selectedSlugs.length >= 3) {
            showToast('Compare up to 3 models at a time');
            renderTray();
            return;
          }
          selectedSlugs.push(slug);
        }
        renderTray();
      },
    };

    tbody.addEventListener('change', (e) => {
      const cb = e.target.closest('[data-cmp-check]');
      if (!cb) return;
      const slug = cb.dataset.cmpCheck;
      if (cb.checked) {
        if (selectedSlugs.length >= 3 && !selectedSlugs.includes(slug)) {
          cb.checked = false;
          showToast('Compare up to 3 models at a time');
          return;
        }
        if (!selectedSlugs.includes(slug)) selectedSlugs.push(slug);
      } else {
        selectedSlugs = selectedSlugs.filter((s) => s !== slug);
      }
      renderTray();
    });

    if (tray) {
      tray.addEventListener('click', (e) => {
        const rem = e.target.closest('[data-tray-remove]');
        if (!rem) return;
        selectedSlugs = selectedSlugs.filter((s) => s !== rem.dataset.trayRemove);
        renderTray();
      });
    }
    if (trayClear) {
      trayClear.addEventListener('click', () => {
        selectedSlugs = [];
        renderTray();
      });
    }
    if (trayMd) {
      trayMd.addEventListener('click', () => {
        const lines = [
          '| Model | Provider | Input / 1M | Output / 1M | Blended / 1M | Context | Coding | Intelligence |',
          '| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |',
          ...selectedSlugs.map((slug) => {
            const tr = rowBySlug.get(slug);
            if (!tr) return '';
            const d = tr.dataset;
            return '| ' + d.name + ' | ' + d.provider + ' | $' + d.input + ' | $' + d.output + ' | $' + d.blended + ' | ' + fmtCtx(d.ctx) + ' | ' + (d.coding || '—') + ' | ' + (d.intel || '—') + ' |';
          }).filter(Boolean),
        ];
        copyText(lines.join('\\n'), 'Comparison table copied as Markdown');
      });
    }

    const applyLeaderboard = (announce = false) => {
      const q = (searchInput?.value || '').trim().toLowerCase();
      const prov = providerSel ? providerSel.value : 'all';
      const cap = capSel ? capSel.value : 'all';

      const matched = allRows.filter((tr) => {
        const d = tr.dataset;
        if (q && !d.search.includes(q)) return false;
        if (prov !== 'all' && d.provider !== prov) return false;
        if (cap === 'tools' && d.tools !== '1') return false;
        if (cap === 'json' && d.json !== '1') return false;
        if (cap === 'cache' && d.hasCache !== '1') return false;
        if (activeFilter === 'open') return d.open === '1';
        if (activeFilter === 'vision') return d.vision === '1';
        if (activeFilter === 'reasoning') return d.reasoning === '1';
        if (activeFilter === 'batch') return d.batch === '1';
        if (activeFilter === 'coding') return d.coding !== '';
        if (activeFilter === 'ctx1m') return Number(d.ctx) >= 1000000;
        if (activeFilter === 'under1') return Number(d.blended) <= 1.0;
        if (activeFilter === 'value') return d.value !== '';
        return true;
      });

      // Missing/empty values always sink to the bottom regardless of sort direction
      matched.sort((a, b) => {
        const aRaw = a.dataset[sortKey];
        const bRaw = b.dataset[sortKey];
        const aMiss = aRaw === undefined || aRaw === '';
        const bMiss = bRaw === undefined || bRaw === '';
        if (aMiss && bMiss) return 0;
        if (aMiss) return 1;
        if (bMiss) return -1;
        return (Number(aRaw) - Number(bRaw)) * sortDir;
      });

      allRows.forEach((tr) => { tr.hidden = true; });
      matched.forEach((tr) => { tr.hidden = false; });
      reorderRows(tbody, matched);

      sortBtns.forEach((btn) => {
        const th = btn.closest('th');
        if (!th) return;
        if (btn.dataset.sort === sortKey) {
          th.setAttribute('aria-sort', sortDir === 1 ? 'ascending' : 'descending');
        } else {
          th.removeAttribute('aria-sort');
        }
      });

      if (countEl) countEl.textContent = 'Showing ' + matched.length + ' of ' + allRows.length + ' models';
      if (announce && statusEl) {
        const activeBtn = sortBtns.find((b) => b.dataset.sort === sortKey);
        const colName = activeBtn ? activeBtn.textContent.trim() : sortKey;
        statusEl.textContent = 'Sorted by ' + colName + ', ' + (sortDir === 1 ? 'ascending' : 'descending') + ', ' + matched.length + ' models';
      }
    };

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        tabBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        activeFilter = btn.dataset.lbFilter;
        if (activeFilter === 'value') { sortKey = 'value'; sortDir = -1; }
        else if (activeFilter === 'coding') { sortKey = 'coding'; sortDir = -1; }
        applyLeaderboard(true);
      });
    });

    sortBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.sort;
        if (sortKey === key) sortDir *= -1;
        else {
          sortKey = key;
          sortDir = (key === 'input' || key === 'output' || key === 'blended' || key === 'cache') ? 1 : -1;
        }
        applyLeaderboard(true);
      });
    });

    if (searchInput) searchInput.addEventListener('input', () => applyLeaderboard(false));
    if (providerSel) providerSel.addEventListener('change', () => applyLeaderboard(false));
    if (capSel) capSel.addEventListener('change', () => applyLeaderboard(false));

    // "/" shortcut focuses search box cleanly
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (searchInput) {
        e.preventDefault();
        searchInput.focus();
      }
    });
  }

  // 4) MODEL DETAIL TCO CALCULATOR
  const modelCalc = document.getElementById('model-tco-calc');
  if (modelCalc && PAGE_DATA.model) {
    const m = PAGE_DATA.model;
    const alts = PAGE_DATA.alts || [];
    const rpd = document.getElementById('mc-rpd');
    const turns = document.getElementById('mc-turns');
    const inT = document.getElementById('mc-in');
    const outT = document.getElementById('mc-out');
    const cache = document.getElementById('mc-cache');
    const batch = document.getElementById('mc-batch');
    const shareBtn = document.getElementById('mc-share-btn');
    const exportGateBtn = document.getElementById('mc-export-gate');
    const guidanceEl = document.getElementById('mc-guidance');
    const resMonth = document.getElementById('mc-monthly');
    const resYear = document.getElementById('mc-annual');
    const resPerReq = document.getElementById('mc-per-req');
    const altBars = document.getElementById('mc-alt-bars');
    const breakEvenEl = document.getElementById('mc-breakeven');
    const gpuMonthly = Number(modelCalc.dataset.gpuMonthly || 0);
    const gpuName = modelCalc.dataset.gpuName || '';
    let lastItems = [];

    const p = new URLSearchParams(window.location.search);
    const pRpd = readIntParam(p, 'rpd', 100, 200000);
    const pTurns = readIntParam(p, 'turns', 1, 20);
    const pIn = readIntParam(p, 'in', 100, 32000);
    const pOut = readIntParam(p, 'out', 50, 8000);
    const pCache = readIntParam(p, 'cache', 0, 95);
    if (pRpd !== null) rpd.value = String(pRpd);
    if (pTurns !== null && turns) turns.value = String(pTurns);
    if (pIn !== null) inT.value = String(pIn);
    if (pOut !== null) outT.value = String(pOut);
    if (pCache !== null) cache.value = String(pCache);
    if (p.get('batch') === '1' && batch) batch.checked = true;

    const updateModelCalc = () => {
      const reqDay = Number(rpd.value);
      const numTurns = Number(turns ? turns.value : 1);
      const inTok = Number(inT.value);
      const outTok = Number(outT.value);
      const cachePct = Number(cache.value);
      const isBatch = Boolean(batch && batch.checked);

      document.getElementById('mc-rpd-val').textContent = fmtNum(reqDay) + '/day';
      if (turns) document.getElementById('mc-turns-val').textContent = numTurns + (numTurns === 1 ? ' turn' : ' turns');
      document.getElementById('mc-in-val').textContent = fmtNum(inTok) + ' tok';
      document.getElementById('mc-out-val').textContent = fmtNum(outTok) + ' tok';
      document.getElementById('mc-cache-val').textContent = cachePct + '%';

      const monthly = calcWorkloadMonthly(m, reqDay, numTurns, inTok, outTok, cachePct, isBatch);
      resMonth.textContent = fmtUsd(monthly);
      resYear.textContent = fmtUsd(monthly * 12);
      resPerReq.textContent = '$' + (monthly / (reqDay * 30)).toFixed(5);
      if (guidanceEl) guidanceEl.innerHTML = guidanceHtml(monthly, m.shortName);

      if (breakEvenEl && gpuMonthly > 0) {
        if (monthly > gpuMonthly) {
          breakEvenEl.innerHTML = '<strong class="text-signal">Self-hosting saves ' + fmtUsd(monthly - gpuMonthly) + '/mo</strong> on ' + esc(gpuName) + ' (' + fmtUsd(gpuMonthly) + '/mo 24/7).';
        } else {
          const mult = monthly > 0 ? (gpuMonthly / monthly) : 0;
          breakEvenEl.innerHTML = 'API is cheaper right now. Self-hosting on ' + esc(gpuName) + ' (' + fmtUsd(gpuMonthly) + '/mo) breaks even at <strong>' + fmtNum(Math.ceil(reqDay * mult)) + ' tasks/day</strong>.';
        }
      }

      if (altBars) {
        const items = [m, ...alts].map((item) => ({
          ...item,
          cost: calcWorkloadMonthly(item, reqDay, numTurns, inTok, outTok, cachePct, isBatch),
        })).sort((a, b) => a.cost - b.cost);
        lastItems = items;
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

    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        const url = writeParams({
          rpd: rpd.value,
          turns: turns ? turns.value : 1,
          in: inT.value,
          out: outT.value,
          cache: cache.value,
          batch: batch && batch.checked ? '1' : '',
        });
        copyText(url, 'Share link copied');
      });
    }
    if (exportGateBtn) {
      exportGateBtn.addEventListener('click', () => {
        const fast = lastItems[0] || m;
        const baseMonthly = calcWorkloadMonthly(m, Number(rpd.value), Number(turns ? turns.value : 1), Number(inT.value), Number(outT.value), Number(cache.value), Boolean(batch && batch.checked));
        const routed = baseMonthly * 0.4 + fast.cost * 0.6;
        openGateModal({
          title: m.shortName + ' vs ' + fast.shortName,
          baselineName: m.shortName,
          baselineSlug: m.slug,
          fastName: fast.shortName,
          fastSlug: fast.slug,
          monthlyBase: baseMonthly,
          monthlyRouted: Math.min(baseMonthly, routed),
          splitPct: 60,
        });
      });
    }

    [rpd, turns, inT, outT, cache, batch].forEach((el) => el && el.addEventListener('input', updateModelCalc));
    updateModelCalc();
  }

  // 5) COMPARE HEAD-TO-HEAD CALCULATOR
  const cmpCalc = document.getElementById('compare-calc');
  if (cmpCalc && PAGE_DATA.pair) {
    const { a, b } = PAGE_DATA.pair;
    const rpd = document.getElementById('cc-rpd');
    const inT = document.getElementById('cc-in');
    const outT = document.getElementById('cc-out');
    const cache = document.getElementById('cc-cache');
    const shareBtn = document.getElementById('cc-share-btn');
    const exportGateBtn = document.getElementById('cc-export-gate');
    let lastDelta = { costA: 0, costB: 0 };

    const p = new URLSearchParams(window.location.search);
    const pRpd = readIntParam(p, 'rpd', 100, 200000);
    const pIn = readIntParam(p, 'in', 100, 32000);
    const pOut = readIntParam(p, 'out', 50, 8000);
    const pCache = readIntParam(p, 'cache', 0, 90);
    if (pRpd !== null) rpd.value = String(pRpd);
    if (pIn !== null) inT.value = String(pIn);
    if (pOut !== null) outT.value = String(pOut);
    if (pCache !== null) cache.value = String(pCache);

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
      lastDelta = { costA, costB, reqDay, inTok, outTok, cachePct };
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

    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        copyText(writeParams({ rpd: rpd.value, in: inT.value, out: outT.value, cache: cache.value }), 'Share link copied');
      });
    }
    if (exportGateBtn) {
      exportGateBtn.addEventListener('click', () => {
        const high = lastDelta.costA >= lastDelta.costB ? { m: a, c: lastDelta.costA } : { m: b, c: lastDelta.costB };
        const low = lastDelta.costA >= lastDelta.costB ? { m: b, c: lastDelta.costB } : { m: a, c: lastDelta.costA };
        openGateModal({
          title: a.shortName + ' vs ' + b.shortName,
          baselineName: high.m.shortName,
          baselineSlug: high.m.slug,
          fastName: low.m.shortName,
          fastSlug: low.m.slug,
          monthlyBase: high.c,
          monthlyRouted: high.c * 0.4 + low.c * 0.6,
          splitPct: 60,
        });
      });
    }

    [rpd, inT, outT, cache].forEach((el) => el && el.addEventListener('input', updateCmp));
    updateCmp();
  }

  // 6) COMPARE HUB 2- OR 3-MODEL PICKER
  const customCmp = document.getElementById('custom-compare-hub');
  if (customCmp && Array.isArray(PAGE_DATA.allModels)) {
    const models = PAGE_DATA.allModels;
    const selA = document.getElementById('pick-a');
    const selB = document.getElementById('pick-b');
    const selC = document.getElementById('pick-c');
    const rpd = document.getElementById('ch-rpd');
    const turns = document.getElementById('ch-turns');
    const inT = document.getElementById('ch-in');
    const outT = document.getElementById('ch-out');
    const cache = document.getElementById('ch-cache');
    const batch = document.getElementById('ch-batch');
    const shareBtn = document.getElementById('ch-share-btn');
    const exportGateBtn = document.getElementById('ch-export-gate');
    const out = document.getElementById('pick-output');
    let lastGateState = null;

    const params = new URLSearchParams(window.location.search);
    const listParam = params.get('models');
    if (listParam) {
      const slugs = listParam.split(',').map((s) => s.trim()).filter((s) => models.some((m) => m.slug === s));
      if (slugs[0]) selA.value = slugs[0];
      if (slugs[1]) selB.value = slugs[1];
      if (slugs[2] && selC) selC.value = slugs[2];
    } else {
      if (params.get('a') && models.some((m) => m.slug === params.get('a'))) selA.value = params.get('a');
      if (params.get('b') && models.some((m) => m.slug === params.get('b'))) selB.value = params.get('b');
      if (params.get('c') && selC && models.some((m) => m.slug === params.get('c'))) selC.value = params.get('c');
    }

    let lastMd = '';

    const capStr = (m) => [
      m.hasTools ? 'Tools' : null,
      m.hasStructuredOutputs ? 'JSON' : null,
      m.hasReasoning ? 'Reasoning' : null,
      m.hasVision ? 'Vision' : null,
    ].filter(Boolean).join(' · ') || 'Text';

    const renderPick = () => {
      const picks = [
        models.find((m) => m.slug === selA.value) || models[0],
        models.find((m) => m.slug === selB.value) || models[1],
      ];
      if (selC && selC.value) {
        const c = models.find((m) => m.slug === selC.value);
        if (c) picks.push(c);
      }

      const reqDay = Number(rpd ? rpd.value : 10000);
      const numTurns = Number(turns ? turns.value : 1);
      const inTok = Number(inT ? inT.value : 1500);
      const outTok = Number(outT ? outT.value : 500);
      const cachePct = Number(cache ? cache.value : 30);
      const useBatch = Boolean(batch && batch.checked);
      const monthTasks = reqDay * 30;

      if (rpd) document.getElementById('ch-rpd-val').textContent = fmtNum(reqDay) + '/day';
      if (turns) document.getElementById('ch-turns-val').textContent = numTurns + (numTurns === 1 ? ' turn' : ' turns');
      if (inT) document.getElementById('ch-in-val').textContent = fmtNum(inTok) + ' tok';
      if (outT) document.getElementById('ch-out-val').textContent = fmtNum(outTok) + ' tok';
      if (cache) document.getElementById('ch-cache-val').textContent = cachePct + '%';

      const costs = picks.map((m) => calcWorkloadMonthly(m, reqDay, numTurns, inTok, outTok, cachePct, useBatch));
      const minCost = Math.min(...costs);

      writeParams({ models: picks.map((p) => p.slug).join(','), a: '', b: '', c: '' });

      const cardsHtml = picks.map((m, i) => {
        const isWin = costs[i] === minCost;
        const per1k = monthTasks > 0 ? (costs[i] / monthTasks) * 1000 : 0;
        const perDollar = costs[i] > 0 ? Math.round(monthTasks / costs[i]) : 0;
        return '<div class="result-box' + (isWin ? ' highlight' : '') + '">'
          + '<div class="result-k">' + esc(m.shortName) + (isWin ? ' · Lowest' : '') + '</div>'
          + '<div class="result-v">' + fmtUsd(costs[i]) + '</div>'
          + '<div class="result-s">' + fmtUsd(per1k) + '/1K tasks · ' + fmtNum(perDollar) + ' tasks/$1</div>'
          + '</div>';
      }).join('');

      const rows = [
        ['Provider', ...picks.map((m) => esc(m.provider))],
        ['Input / 1M', ...picks.map((m) => '$' + m.inputPer1M)],
        ['Output / 1M', ...picks.map((m) => '$' + m.outputPer1M)],
        ['Blended / 1M', ...picks.map((m) => '$' + m.blendedPer1M)],
        ['Cache read / 1M', ...picks.map((m) => m.cacheReadPer1M !== null ? '$' + m.cacheReadPer1M : '—')],
        ['Context window', ...picks.map((m) => fmtCtx(m.contextLength))],
        ['Intelligence Index', ...picks.map((m) => m.intelligenceIndex ?? '—')],
        ['Coding Agent Index', ...picks.map((m) => m.codingIndex ?? '—')],
        ['Design Arena Elo', ...picks.map((m) => m.topArenaElo ?? '—')],
        ['Capabilities', ...picks.map((m) => esc(capStr(m)))],
        ['Weights / VRAM (Q4)', ...picks.map((m) => m.isOpenWeight ? ('Open · ~' + (m.vramQ4GB || '?') + ' GB') : 'Proprietary API')],
      ];

      const mdLines = [
        '### TokenMeter Model Comparison (' + fmtNum(reqDay) + ' tasks/day, ' + numTurns + ' turn(s))',
        '| Metric | ' + picks.map((m) => m.shortName).join(' | ') + ' |',
        '| :--- | ' + picks.map(() => '---:').join(' | ') + ' |',
        '| Monthly Bill | ' + costs.map((c) => fmtUsd(c)).join(' | ') + ' |',
        ...rows.map((r) => '| ' + r[0] + ' | ' + r.slice(1).map((c) => String(c).replace(/&middot;|·/g, '/')).join(' | ') + ' |'),
      ];
      lastMd = mdLines.join('\\n');

      const maxCost = Math.max(...costs);
      const hiIdx = costs.indexOf(maxCost);
      const loIdx = costs.indexOf(minCost);
      lastGateState = {
        base: picks[hiIdx],
        fast: picks[loIdx],
        cBase: costs[hiIdx],
        cFast: costs[loIdx],
      };

      out.innerHTML = '<div class="result-grid" style="grid-template-columns:repeat(' + picks.length + ', minmax(0, 1fr));">' + cardsHtml + '</div>'
        + '<div class="table-wrap" style="margin-bottom:14px;"><table>'
        + '<thead><tr><th>Metric</th>' + picks.map((m) => '<th>' + esc(m.shortName) + '</th>').join('') + '</tr></thead>'
        + '<tbody>' + rows.map((r) => '<tr><td>' + esc(r[0]) + '</td>' + r.slice(1).map((v) => '<td class="num">' + v + '</td>').join('') + '</tr>').join('') + '</tbody>'
        + '</table></div>'
        + '<div style="display:flex;gap:8px;flex-wrap:wrap;">'
        + picks.map((m) => '<a class="btn btn-secondary btn-sm" href="' + u('/models/' + safeSlug(m.slug) + '/') + '">Inspect ' + esc(m.shortName) + '</a>').join('')
        + '</div>';
    };

    if (shareBtn) shareBtn.addEventListener('click', () => copyText(window.location.href, 'Comparison URL copied'));
    if (exportGateBtn) {
      exportGateBtn.addEventListener('click', () => {
        if (!lastGateState) return;
        openGateModal({
          title: lastGateState.base.shortName + ' vs ' + lastGateState.fast.shortName,
          baselineName: lastGateState.base.shortName,
          baselineSlug: lastGateState.base.slug,
          fastName: lastGateState.fast.shortName,
          fastSlug: lastGateState.fast.slug,
          monthlyBase: lastGateState.cBase,
          monthlyRouted: lastGateState.cBase * 0.4 + lastGateState.cFast * 0.6,
          splitPct: 60,
        });
      });
    }

    [selA, selB, selC, rpd, turns, inT, outT, cache, batch].forEach((el) => {
      if (!el) return;
      el.addEventListener('input', renderPick);
      el.addEventListener('change', renderPick);
    });
    renderPick();
  }

  // 7) DEDICATED WORKLOAD CALCULATORS
  const calcType = document.body.dataset.calcType || '';

  if (calcType === 'tokenizer' && Array.isArray(PAGE_DATA.calcModels)) {
    const models = PAGE_DATA.calcModels;
    const sel = document.getElementById('tk-model');
    const sysEl = document.getElementById('tk-sys');
    const userEl = document.getElementById('tk-user');
    const stepsEl = document.getElementById('tk-steps');
    const runsEl = document.getElementById('tk-runs');
    const cacheEl = document.getElementById('tk-cache');
    const outEl = document.getElementById('tk-out');
    const mdBtn = document.getElementById('tk-md-btn');
    const thresholdEl = document.getElementById('tk-threshold-banner');
    const stepRowsEl = document.getElementById('tk-step-rows');
    const barsEl = document.getElementById('tk-compare-bars');
    let lastMd = '';

    const run = () => {
      const m = models.find((x) => x.slug === sel.value) || models[0];
      const sysTok = estimateTokens(sysEl.value).tokens;
      const userTok = estimateTokens(userEl.value).tokens;
      const steps = Number(stepsEl.value);
      const runsDay = Number(runsEl.value);
      const hitPct = Number(cacheEl.value);
      const outTok = Number(outEl.value);

      document.getElementById('tk-sys-tok').textContent = fmtNum(sysTok) + ' tok';
      document.getElementById('tk-user-tok').textContent = fmtNum(userTok) + ' tok';
      document.getElementById('tk-steps-val').textContent = steps + (steps === 1 ? ' step' : ' steps');
      document.getElementById('tk-runs-val').textContent = fmtNum(runsDay) + '/day';
      document.getElementById('tk-cache-val').textContent = hitPct + '%';
      document.getElementById('tk-out-val').textContent = fmtNum(outTok) + ' tok';

      const cacheEligible = sysTok >= 1024;
      if (thresholdEl) {
        if (cacheEligible) {
          thresholdEl.className = 'cache-badge-row is-ok';
          thresholdEl.textContent = 'Prefix ' + fmtNum(sysTok) + ' tokens clears the 1,024-token prompt caching threshold. Static instructions & tool schemas stay cached across steps.';
        } else {
          thresholdEl.className = 'cache-badge-row is-warn';
          thresholdEl.textContent = 'Prefix ' + fmtNum(sysTok) + ' tokens is below the 1,024-token auto-cache minimum used by major APIs. Short prefixes pay full input rates on every step unless consolidated.';
        }
      }

      const effHit = cacheEligible ? hitPct / 100 : 0;
      const inPrice = m.inputPer1M;
      const outPrice = m.outputPer1M;
      const cachePrice = m.cacheReadPer1M !== null && m.cacheReadPer1M !== undefined
        ? Math.min(m.cacheReadPer1M, inPrice)
        : inPrice * 0.5;

      let totalUncachedRun = 0;
      let totalCachedRun = 0;
      const checkpoints = [];
      for (let s = 1; s <= steps; s++) {
        const dynamicHistory = (s - 1) * (userTok + outTok);
        const turnIn = sysTok + userTok + dynamicHistory;
        const stepUncached = (turnIn * inPrice + outTok * outPrice) / 1e6;
        const cachedPrefixTokens = (s === 1 ? 0 : sysTok * effHit);
        const uncachedTokens = Math.max(0, turnIn - cachedPrefixTokens);
        const stepCached = (uncachedTokens * inPrice + cachedPrefixTokens * cachePrice + outTok * outPrice) / 1e6;
        totalUncachedRun += stepUncached;
        totalCachedRun += stepCached;
        if (s === 1 || s === 3 || s === 5 || s === 10 || s === steps) {
          checkpoints.push({ step: s, turnIn, stepUncached, stepCached });
        }
      }

      const monthRuns = runsDay * 30;
      const moUncached = totalUncachedRun * monthRuns;
      const moCached = totalCachedRun * monthRuns;
      const saved = Math.max(0, moUncached - moCached);
      const pct = moUncached > 0 ? Math.round((saved / moUncached) * 100) : 0;

      document.getElementById('tk-monthly-cached').textContent = fmtUsd(moCached);
      document.getElementById('tk-per-run').textContent = fmtUsd(totalCachedRun) + ' per ' + steps + '-step run';
      document.getElementById('tk-monthly-uncached').textContent = fmtUsd(moUncached);
      document.getElementById('tk-monthly-saved').textContent = fmtUsd(saved);
      document.getElementById('tk-saved-pct').textContent = pct + '% saved via prefix cache';

      if (stepRowsEl) {
        stepRowsEl.innerHTML = checkpoints.map((c) => '<tr>'
          + '<td>Step ' + c.step + '</td>'
          + '<td class="right num">' + fmtNum(c.turnIn) + ' tok</td>'
          + '<td class="right num">' + fmtUsd(c.stepUncached) + '</td>'
          + '<td class="right num text-signal">' + fmtUsd(c.stepCached) + '</td>'
          + '</tr>').join('');
      }

      const modelCosts = models.slice(0, 8).map((cm) => {
        const cIn = cm.inputPer1M;
        const cOut = cm.outputPer1M;
        const cCache = cm.cacheReadPer1M !== null && cm.cacheReadPer1M !== undefined ? Math.min(cm.cacheReadPer1M, cIn) : cIn * 0.5;
        let runCost = 0;
        for (let s = 1; s <= steps; s++) {
          const turnIn = sysTok + userTok + (s - 1) * (userTok + outTok);
          const cp = s === 1 ? 0 : sysTok * effHit;
          runCost += ((turnIn - cp) * cIn + cp * cCache + outTok * cOut) / 1e6;
        }
        return { ...cm, monthly: runCost * monthRuns };
      }).sort((a, b) => a.monthly - b.monthly);

      const maxM = Math.max(...modelCosts.map((x) => x.monthly), 0.01);
      if (barsEl) {
        barsEl.innerHTML = modelCosts.map((x, idx) => {
          const w = Math.max(4, Math.round((x.monthly / maxM) * 100));
          return '<div class="bar-item' + (idx === 0 ? ' winner' : '') + '">'
            + '<div class="bar-top"><span class="bar-name"><a href="' + u('/models/' + safeSlug(x.slug) + '/') + '">' + esc(x.shortName) + '</a></span>'
            + '<span class="bar-cost">' + fmtUsd(x.monthly) + '/mo</span></div>'
            + '<div class="bar-track"><div class="bar-fill" style="width:' + w + '%"></div></div>'
            + '</div>';
        }).join('');
      }

      const gEl = document.querySelector('[data-calc-guidance]');
      if (gEl) gEl.innerHTML = guidanceHtml(moCached, m.shortName);
      lastMd = [
        '### Agent Loop Cost Estimate (' + m.shortName + ')',
        '- Static prefix: ' + fmtNum(sysTok) + ' tok (' + (cacheEligible ? 'cache eligible' : 'below 1,024 cache min') + ')',
        '- Turn delta: ' + fmtNum(userTok) + ' in / ' + fmtNum(outTok) + ' out · ' + steps + ' steps · ' + fmtNum(runsDay) + ' runs/day',
        '- Uncached monthly: ' + fmtUsd(moUncached) + ' | Cached monthly: ' + fmtUsd(moCached) + ' (' + pct + '% saved)',
      ].join('\\n');
    };

    if (mdBtn) mdBtn.addEventListener('click', () => copyText(lastMd, 'Agent loop summary copied'));
    [sel, sysEl, userEl, stepsEl, runsEl, cacheEl, outEl].forEach((e) => e && e.addEventListener('input', run));
    run();
  }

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
      const gEl = document.querySelector('[data-calc-guidance]');
      if (gEl) gEl.innerHTML = guidanceHtml(monthly, m.shortName);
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
      const gEl = document.querySelector('[data-calc-guidance]');
      if (gEl) gEl.innerHTML = guidanceHtml(monthly, m.shortName);
    };
    [sel, devs, tasks, steps, ctx, cache].forEach((e) => e && e.addEventListener('input', run));
    run();
  }

  if (calcType === 'vram' && Array.isArray(PAGE_DATA.gpus)) {
    const gpus = PAGE_DATA.gpus;
    const presetEl = document.getElementById('vr-preset');
    const paramsEl = document.getElementById('vr-params');
    const quantEl = document.getElementById('vr-quant');
    const kvQuantEl = document.getElementById('vr-kv-quant');
    const ctxEl = document.getElementById('vr-ctx');
    const concEl = document.getElementById('vr-conc');
    const qBytes = { fp16: 2.0, bf16: 2.0, int8: 1.05, q6: 0.82, q5: 0.70, q4: 0.58, iq3: 0.44 };
    const kvMult = { fp16: 1.0, fp8: 0.5, q4: 0.28 };
    const PRESETS = {
      'dense-8': { params: 8, active: 8, kvScale: 8 },
      'dense-27': { params: 27, active: 27, kvScale: 27 },
      'dense-32': { params: 32, active: 32, kvScale: 32 },
      'dense-70': { params: 70, active: 70, kvScale: 70 },
      'moe-109-17': { params: 109, active: 17, kvScale: 24 },
      'moe-235-22': { params: 235, active: 22, kvScale: 32 },
      'moe-671-37': { params: 671, active: 37, kvScale: 42 },
    };

    const run = () => {
      const presetKey = presetEl ? presetEl.value : 'custom';
      const preset = PRESETS[presetKey] || null;
      const pB = Number(paramsEl.value);
      const effectiveKvB = preset ? preset.kvScale : pB;
      const effectiveActiveB = preset ? preset.active : pB;
      const q = quantEl.value;
      const kvQ = kvQuantEl ? kvQuantEl.value : 'fp16';
      const ctxK = Number(ctxEl.value);
      const conc = Number(concEl.value);
      const bytes = qBytes[q] || 0.58;
      const kvFactor = kvMult[kvQ] || 1.0;

      const weightsGB = pB * bytes * 1.06;
      const kvGB = (effectiveKvB / 70) * 0.32 * ctxK * conc * kvFactor;
      const overheadGB = Math.max(1.5, weightsGB * 0.08 + 1.0);
      const totalGB = weightsGB + kvGB + overheadGB;

      let rec = gpus[gpus.length - 1];
      for (const g of gpus) {
        if (totalGB <= g.usableVramGB) { rec = g; break; }
      }
      const exceedsMax = totalGB > rec.usableVramGB;
      const capDenom = Math.max(rec.vramGB, totalGB);
      const wPct = Math.max(2, (weightsGB / capDenom) * 100);
      const kvPct = Math.max(1, (kvGB / capDenom) * 100);
      const rtPct = Math.max(1, (overheadGB / capDenom) * 100);
      const utilPct = Math.round((totalGB / rec.vramGB) * 100);

      document.getElementById('vr-params-val').textContent = pB + 'B' + (preset && preset.active < pB ? ' (' + preset.active + 'B active)' : '');
      document.getElementById('vr-ctx-val').textContent = ctxK + 'K';
      document.getElementById('vr-conc-val').textContent = conc + ' users';
      document.getElementById('vr-total').textContent = totalGB.toFixed(1) + ' GB';
      document.getElementById('vr-breakdown').textContent = 'Weights ' + weightsGB.toFixed(1) + 'G · KV ' + kvGB.toFixed(1) + 'G · Runtime ' + overheadGB.toFixed(1) + 'G';
      document.getElementById('vr-gpu').textContent = exceedsMax ? rec.name + '+' : rec.name;
      document.getElementById('vr-gpu-cost').textContent = '$' + rec.hourlyUsd.toFixed(2) + '/hr · ' + fmtUsd(rec.monthly24x7Usd) + '/mo (24/7)';

      const totalBox = document.getElementById('vr-total-box');
      if (totalBox) totalBox.className = 'result-box ' + (exceedsMax ? 'warn' : 'highlight');

      const stackWrap = document.getElementById('vr-stack-wrap');
      const segW = document.getElementById('vr-stack-weights');
      const segK = document.getElementById('vr-stack-kv');
      const segR = document.getElementById('vr-stack-runtime');
      const headroom = document.getElementById('vr-headroom');
      if (stackWrap) stackWrap.classList.toggle('is-warn', exceedsMax);
      if (segW) segW.style.width = wPct.toFixed(1) + '%';
      if (segK) segK.style.width = kvPct.toFixed(1) + '%';
      if (segR) segR.style.width = rtPct.toFixed(1) + '%';
      if (headroom) {
        headroom.textContent = exceedsMax
          ? 'Exceeds ' + rec.vramGB + ' GB — add replicas or lower quant'
          : utilPct + '% of ' + rec.vramGB + ' GB (' + (rec.vramGB - totalGB).toFixed(1) + ' GB free)';
      }

      const speedEl = document.getElementById('vr-speed');
      const speedSubEl = document.getElementById('vr-speed-sub');
      if (speedEl && speedSubEl) {
        const scale = Math.max(0.45, Math.min(2.6, Math.sqrt(70 / Math.max(7, effectiveActiveB)) * (q === 'fp16' || q === 'bf16' ? 0.65 : 1.0)));
        const singleTps = Math.round((rec.singleStreamTokPerSec || 70) * scale);
        const batchTps = Math.round((rec.batchedTokPerSec || 300) * scale * Math.min(1.3, 0.75 + conc * 0.03));
        speedEl.textContent = '~' + singleTps + ' tok/s';
        speedSubEl.textContent = 'Single stream · ~' + batchTps + ' tok/s batched';
      }
    };

    if (presetEl) {
      presetEl.addEventListener('change', () => {
        const p = PRESETS[presetEl.value];
        if (p) paramsEl.value = String(p.params);
        run();
      });
    }
    paramsEl.addEventListener('input', () => {
      if (presetEl) presetEl.value = 'custom';
      run();
    });
    [quantEl, kvQuantEl, ctxEl, concEl].forEach((e) => e && e.addEventListener('input', run));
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

  // 8) /models/ DIRECTORY INTERACTIVE FILTERING
  const dirTable = document.getElementById('models-dir-table');
  if (dirTable) {
    const rows = Array.from(dirTable.querySelectorAll('tbody tr'));
    const qEl = document.getElementById('md-search');
    const provEl = document.getElementById('md-provider');
    const licEl = document.getElementById('md-license');
    const capEl = document.getElementById('md-cap');
    const priceEl = document.getElementById('md-price');
    const countEl = document.getElementById('md-count');

    const applyDir = () => {
      const q = (qEl?.value || '').trim().toLowerCase();
      const prov = provEl ? provEl.value : 'all';
      const lic = licEl ? licEl.value : 'all';
      const cap = capEl ? capEl.value : 'all';
      const maxP = priceEl && priceEl.value !== 'all' ? Number(priceEl.value) : Infinity;

      let shown = 0;
      rows.forEach((tr) => {
        const d = tr.dataset;
        let ok = true;
        if (q && !d.search.includes(q)) ok = false;
        if (prov !== 'all' && d.provider !== prov) ok = false;
        if (lic === 'open' && d.open !== '1') ok = false;
        if (lic === 'proprietary' && d.open === '1') ok = false;
        if (cap === 'tools' && d.tools !== '1') ok = false;
        if (cap === 'json' && d.json !== '1') ok = false;
        if (cap === 'cache' && d.cache !== '1') ok = false;
        if (cap === 'batch' && d.batch !== '1') ok = false;
        if (cap === 'vision' && d.vision !== '1') ok = false;
        if (Number(d.blended) > maxP) ok = false;
        tr.hidden = !ok;
        if (ok) shown++;
      });
      if (countEl) countEl.textContent = 'Showing ' + shown + ' of ' + rows.length;
    };

    [qEl, provEl, licEl, capEl, priceEl].forEach((el) => {
      if (!el) return;
      el.addEventListener('input', applyDir);
      el.addEventListener('change', applyDir);
    });
  }

  // 9) /pro-kit/#log-auditor 20-ROW BROWSER USAGE-LOG AUDITOR GATE
  const laInput = document.getElementById('la-input');
  const laFile = document.getElementById('la-file');
  const laSample = document.getElementById('la-load-sample');
  const laRun = document.getElementById('la-run-btn');
  const laStatus = document.getElementById('la-status');
  const laResults = document.getElementById('la-results');
  if (laInput && laResults && PAGE_DATA.priceMap) {
    const FREE_LIMIT = 20;
    const priceMap = PAGE_DATA.priceMap;
    const cheapTarget = PAGE_DATA.cheapModel || { id: 'deepseek/deepseek-v4.1-flash-1214', name: 'Fast tier', in: 0.14, out: 0.28 };
    const frontierFallback = PAGE_DATA.frontierModel || { id: 'anthropic/claude-opus-5.6', name: 'Frontier', in: 4, out: 20 };

    const buildSampleLog = () => {
      const lines = ['model,tokens_prompt,tokens_completion,cached_tokens,cost_total,app_name,async_eligible'];
      const apps = ['classify_support', 'extract_receipt', 'tag_emails', 'summarize_ticket', 'coding_agent', 'architecture_review', 'translate_docs', 'sentiment_batch', 'route_classifier'];
      for (let i = 0; i < 45; i++) {
        const app = apps[i % apps.length];
        const model = app === 'route_classifier'
          ? cheapTarget.id
          : (i % 3 === 0 ? 'openai/gpt-6.3-astra' : frontierFallback.id);
        const promptTok = app === 'architecture_review' || app === 'coding_agent' ? 6800 + (i % 4) * 900 : 2100 + (i % 5) * 450;
        const outTok = app === 'classify_support' || app === 'tag_emails' || app === 'sentiment_batch' ? 95 : (app === 'extract_receipt' ? 210 : 540);
        const cached = app === 'coding_agent' ? Math.round(promptTok * 0.4) : 0;
        const p = priceMap[model] || { in: frontierFallback.in, out: frontierFallback.out, cache: frontierFallback.in * 0.1 };
        const cacheRate = p.cache !== null && p.cache !== undefined ? Math.min(p.cache, p.in) : p.in;
        const cost = ((promptTok - cached) * p.in + cached * cacheRate + outTok * p.out) / 1e6;
        const asyncEl = /extract|tag|summarize|translate|sentiment/.test(app) ? 'true' : 'false';
        lines.push(model + ',' + promptTok + ',' + outTok + ',' + cached + ',' + cost.toFixed(4) + ',' + app + ',' + asyncEl);
      }
      return lines.join('\\n');
    };

    const parseRecords = (raw) => {
      const text = String(raw || '').trim();
      if (!text) return [];
      const lines = text.split(/\\r?\\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length === 0) return [];
      const records = [];
      if (lines[0].startsWith('{')) {
        for (const line of lines) {
          try {
            const obj = JSON.parse(line);
            records.push({
              model: String(obj.model || obj.model_name || obj.model_id || frontierFallback.id),
              inTok: Number(obj.inputTokens ?? obj.tokens_prompt ?? obj.prompt_tokens ?? obj.input_tokens ?? obj.usage?.prompt_tokens ?? 1000) || 0,
              outTok: Number(obj.outputTokens ?? obj.tokens_completion ?? obj.completion_tokens ?? obj.output_tokens ?? obj.usage?.completion_tokens ?? 250) || 0,
              cachedTok: Number(obj.cachedTokens ?? obj.cached_tokens ?? obj.cache_read_tokens ?? obj.usage?.prompt_tokens_details?.cached_tokens ?? 0) || 0,
              costUsd: obj.costUsd !== undefined ? Number(obj.costUsd) : (obj.cost_total !== undefined ? Number(obj.cost_total) : null),
              task: String(obj.task || obj.task_type || obj.app_name || obj.app || obj.endpoint || 'general'),
              asyncEligible: String(obj.asyncEligible ?? obj.async_eligible ?? obj.batch_eligible ?? 'false').toLowerCase() === 'true',
            });
          } catch { /* skip malformed line */ }
        }
        return records;
      }
      const headers = lines[0].toLowerCase().split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
      const find = (...names) => headers.findIndex((h) => names.includes(h));
      const idxModel = find('model', 'model_name', 'model_id');
      const idxIn = find('tokens_prompt', 'prompt_tokens', 'input_tokens', 'inputtokens', 'prompttokens');
      const idxOut = find('tokens_completion', 'completion_tokens', 'output_tokens', 'outputtokens', 'completiontokens');
      const idxCache = find('cached_tokens', 'cache_read_tokens', 'prompt_tokens_cached', 'cachedtokens');
      const idxCost = find('cost_total', 'costusd', 'cost', 'total_cost', 'usage_usd');
      const idxTask = find('app_name', 'task', 'task_type', 'app', 'endpoint', 'route', 'tag');
      const idxAsync = find('async_eligible', 'asynceligible', 'batch_eligible');
      const start = idxModel !== -1 || idxIn !== -1 ? 1 : 0;
      for (let i = start; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        if (cols.length < 3) continue;
        records.push({
          model: idxModel !== -1 ? (cols[idxModel] || frontierFallback.id) : (cols[0] || frontierFallback.id),
          inTok: Number(idxIn !== -1 ? cols[idxIn] : cols[1]) || 0,
          outTok: Number(idxOut !== -1 ? cols[idxOut] : cols[2]) || 0,
          cachedTok: Number(idxCache !== -1 ? cols[idxCache] : (cols[3] || 0)) || 0,
          costUsd: idxCost !== -1 && cols[idxCost] !== '' ? Number(cols[idxCost]) : null,
          task: idxTask !== -1 ? (cols[idxTask] || 'general') : 'general',
          asyncEligible: idxAsync !== -1 && String(cols[idxAsync] || '').toLowerCase() === 'true',
        });
      }
      return records;
    };

    const runAudit = () => {
      const all = parseRecords(laInput.value);
      if (all.length === 0) {
        laResults.innerHTML = '<p style="margin:0;color:var(--text-muted);font-size:0.875rem;">No valid CSV or JSONL rows detected. Click <strong>Load 45-call sample log</strong> to test immediately.</p>';
        return;
      }
      const slice = all.slice(0, FREE_LIMIT);
      const lockedCount = Math.max(0, all.length - FREE_LIMIT);
      if (laStatus) {
        laStatus.textContent = lockedCount > 0
          ? 'Previewing ' + slice.length + ' of ' + all.length + ' rows (' + lockedCount + ' locked in browser preview).'
          : 'Analyzed all ' + slice.length + ' rows locally.';
      }

      let spend = 0;
      let routeSave = 0;
      let cacheSave = 0;
      let batchSave = 0;
      const flagged = [];
      for (const r of slice) {
        const p = priceMap[r.model] || { in: frontierFallback.in, out: frontierFallback.out, cache: frontierFallback.in * 0.1 };
        const uncachedIn = Math.max(0, r.inTok - r.cachedTok);
        const cacheRate = p.cache !== null && p.cache !== undefined ? Math.min(p.cache, p.in) : p.in;
        const computedCost = (uncachedIn * p.in + r.cachedTok * cacheRate + r.outTok * p.out) / 1e6;
        const cost = Number.isFinite(r.costUsd) ? r.costUsd : computedCost;
        spend += cost;

        const isSimple = /(classify|extract|tag|summarize|route|moderation|sentiment|translate|label|parse)/i.test(r.task);
        let recSave = 0;
        let reason = '';
        if (isSimple) {
          const fastCost = (r.inTok * cheapTarget.in + r.outTok * cheapTarget.out) / 1e6;
          if (cost > fastCost) {
            recSave = cost - fastCost;
            routeSave += recSave;
            reason = 'Tier routing -> ' + cheapTarget.name;
          }
        }
        if (r.inTok >= 2000 && r.cachedTok === 0) {
          const cSave = cost * 0.35;
          cacheSave += cSave;
          if (!reason) { recSave = cSave; reason = 'Uncached >=2K-tok prefix'; }
        }
        if (r.asyncEligible) {
          const bSave = cost * 0.5;
          batchSave += bSave;
          if (!reason) { recSave = bSave; reason = 'Batch API eligible (50%)'; }
        }
        if (recSave > 0 && flagged.length < 6) {
          flagged.push({ model: r.model, task: r.task, cost, recSave, reason });
        }
      }

      const totalRecover = Math.min(spend * 0.85, routeSave + cacheSave * 0.5 + batchSave * 0.5);
      const scale30 = 30;
      const runRate = spend * scale30;
      const save30 = totalRecover * scale30;
      const cutPct = spend > 0 ? Math.round((totalRecover / spend) * 100) : 0;

      const gateHtml = lockedCount > 0
        ? '<div class="gate-lock-bar">'
          + '<div><h3>' + lockedCount + ' more log rows locked in browser preview</h3>'
          + '<p>Run <code>node cli/tokenmeter.mjs audit your-log.csv --html report.html</code> locally for unlimited rows, SHA-256 duplicate detection, standalone HTML reports, and the <code>localhost:8787</code> auto-router with a hard USD cap.</p></div>'
          + (PAGE_DATA.checkoutUrl
              ? '<a class="btn btn-primary btn-sm" href="' + esc(PAGE_DATA.checkoutUrl) + '" target="_blank" rel="noopener noreferrer" data-verified-external="1">Get local kit (' + esc(PAGE_DATA.priceDisplay || '$19') + ')</a>'
              : '<a class="btn btn-primary btn-sm" href="' + u('/docs/') + '">Read setup docs</a>')
          + '</div>'
        : '';

      const tableHtml = flagged.length
        ? '<div class="table-wrap" style="margin-top:12px;"><table>'
          + '<thead><tr><th>Model</th><th>Task</th><th>Issue</th><th class="right">Call cost</th><th class="right">Saveable</th></tr></thead>'
          + '<tbody>' + flagged.map((f) => '<tr><td><code>' + esc(f.model) + '</code></td><td>' + esc(f.task) + '</td><td>' + esc(f.reason) + '</td><td class="right num">' + fmtUsd(f.cost) + '</td><td class="right num text-signal">' + fmtUsd(f.recSave) + '</td></tr>').join('') + '</tbody>'
          + '</table></div>'
        : '<p style="margin:8px 0 0;font-size:0.875rem;color:var(--text-muted);">No obvious over-spending calls found in the first ' + slice.length + ' rows.</p>';

      laResults.innerHTML = '<div class="result-grid">'
        + '<div class="result-box"><div class="result-k">Rows audited</div><div class="result-v">' + slice.length + ' / ' + all.length + '</div><div class="result-s">Processed locally in browser</div></div>'
        + '<div class="result-box"><div class="result-k">Sample spend (×30/mo)</div><div class="result-v">' + fmtUsd(spend) + '</div><div class="result-s">' + fmtUsd(runRate) + ' projected / mo</div></div>'
        + '<div class="result-box highlight"><div class="result-k">Recoverable (' + cutPct + '%)</div><div class="result-v">' + fmtUsd(totalRecover) + '</div><div class="result-s">' + fmtUsd(save30) + '/mo (routing ' + fmtUsd(routeSave) + ' · cache ' + fmtUsd(cacheSave) + ' · batch ' + fmtUsd(batchSave) + ')</div></div>'
        + '</div>'
        + tableHtml
        + gateHtml;
    };

    if (laSample) {
      laSample.addEventListener('click', () => {
        laInput.value = buildSampleLog();
        runAudit();
      });
    }
    if (laRun) laRun.addEventListener('click', runAudit);
    if (laFile) {
      laFile.addEventListener('change', async () => {
        const f = laFile.files?.[0];
        if (!f) return;
        const text = await f.text();
        laInput.value = text.slice(0, 200000);
        runAudit();
      });
    }
  }
})();
`;
