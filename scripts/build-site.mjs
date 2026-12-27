import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  escapeHtml,
  formatPer1M,
  formatContext,
  formatNumber,
  shortModelName,
  csvEscape,
  createUrlHelpers,
  formatDateShort,
} from './lib/utils.mjs';
import {
  validateMonetizationConfig,
  computeSriSha384,
  buildCspPolicy,
} from './lib/security.mjs';
import { SITE_CSS, FAVICON_SVG } from './lib/styles.mjs';
import { CLIENT_JS } from './lib/client-js.mjs';
import {
  renderLayout,
  renderBreadcrumbs,
  renderFaqSection,
  makeFaqJsonLd,
  renderProKitBanner,
  renderGpuAffiliateGrid,
  renderAdSlot,
} from './lib/templates.mjs';
import {
  CALCULATOR_META,
  renderCalculatorsHub,
  renderCalculatorPage,
} from './lib/calculators.mjs';
import {
  buildComparisonPairs,
  renderCompareHub,
  renderComparisonPage,
} from './lib/comparisons.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const MAJOR_PROVIDERS = new Set([
  'openai',
  'anthropic',
  'google',
  'deepseek',
  'moonshotai',
  'mistralai',
  'meta',
  'meta-llama',
  'qwen',
  'x-ai',
  'xai',
  'tencent',
  'cohere',
  'prime-intellect',
  'nvidia',
  'microsoft',
]);

async function writeOut(relPath, content) {
  const distRoot = path.resolve(DIST) + path.sep;
  const full = path.resolve(DIST, relPath);
  if (!full.startsWith(distRoot)) {
    throw new Error(`[security] Blocked path traversal attempt: ${relPath}`);
  }
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, content, 'utf8');
}

function selectPriorityModels(models, limit = 140) {
  const scored = models.map((m) => {
    let score = 0;
    if (m.benchmarks.intelligenceIndex !== null) score += 1000 + m.benchmarks.intelligenceIndex * 2;
    if (MAJOR_PROVIDERS.has(m.providerSlug)) score += 300;
    if (m.isOpenWeight) score += 80;
    if (m.cacheReadPer1M !== null) score += 40;
    if (m.batchInputPer1M !== null) score += 30;
    score += Math.min(200, Math.floor((m.created - 1700000000) / 500000));
    return { m, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.m);
}

function pickHeroModels(models) {
  const chosen = [];
  const seen = new Set();
  const add = (m) => {
    if (!m || seen.has(m.slug)) return;
    seen.add(m.slug);
    chosen.push(m);
  };

  // Pick top benchmarked per major provider first
  for (const prov of ['anthropic', 'openai', 'google', 'deepseek', 'moonshotai', 'mistralai', 'meta', 'tencent']) {
    const match = models.find((m) => m.providerSlug === prov && m.benchmarks.intelligenceIndex !== null);
    if (match) add(match);
  }
  // Add top value models
  const valueSorted = [...models]
    .filter((m) => m.valueScore !== null)
    .sort((a, b) => b.valueScore - a.valueScore);
  for (const m of valueSorted) {
    if (chosen.length >= 8) break;
    add(m);
  }
  // Fallback fill
  for (const m of models) {
    if (chosen.length >= 8) break;
    add(m);
  }
  return chosen.slice(0, 8);
}

function renderHomepage(ctx, topPairs) {
  const { models, priorityModels, updatedAt, urlFor } = ctx;
  const heroModels = pickHeroModels(models);
  const heroSlim = heroModels.map((m) => ({
    slug: m.slug,
    shortName: shortModelName(m.name),
    provider: m.provider,
    inputPer1M: m.inputPer1M,
    outputPer1M: m.outputPer1M,
    cacheReadPer1M: m.cacheReadPer1M,
    batchInputPer1M: m.batchInputPer1M,
    batchOutputPer1M: m.batchOutputPer1M,
    contextLength: m.contextLength,
    intelligenceIndex: m.benchmarks.intelligenceIndex,
    isOpenWeight: m.isOpenWeight,
  }));

  const benchmarkedCount = models.filter((m) => m.benchmarks.intelligenceIndex !== null).length;
  const openCount = models.filter((m) => m.isOpenWeight).length;
  const bestValue = [...models]
    .filter((m) => m.valueScore !== null)
    .sort((a, b) => b.valueScore - a.valueScore)[0];

  const rowsHtml = priorityModels
    .map((m) => {
      const sName = shortModelName(m.name);
      const intel = m.benchmarks.intelligenceIndex;
      const val = m.valueScore;
      const searchStr = `${m.name} ${m.provider} ${m.id}`.toLowerCase();
      return `<tr data-search="${escapeHtml(searchStr)}" data-open="${m.isOpenWeight ? '1' : '0'}" data-vision="${m.modalities.hasVision ? '1' : '0'}" data-ctx="${m.contextLength}" data-intel="${intel ?? 0}" data-value="${val ?? 0}" data-input="${m.inputPer1M}" data-output="${m.outputPer1M}" data-blended="${m.blendedPer1M}">
        <td>
          <a class="model-cell-title" href="${escapeHtml(urlFor(`/models/${m.slug}/`))}">${escapeHtml(sName)}</a>
          <span class="model-cell-sub">${escapeHtml(m.provider)}${m.isOpenWeight ? ' · <span class="badge badge-amber" style="padding:1px 6px;font-size:0.65rem;">Open</span>' : ''}${m.modalities.hasVision ? ' · Vision' : ''}</span>
        </td>
        <td class="right num">${escapeHtml(formatPer1M(m.inputPer1M))}</td>
        <td class="right num">${escapeHtml(formatPer1M(m.outputPer1M))}</td>
        <td class="right num" style="font-weight:700;color:#fff;">${escapeHtml(formatPer1M(m.blendedPer1M))}</td>
        <td class="right num">${escapeHtml(formatPer1M(m.cacheReadPer1M))}</td>
        <td class="right num">${escapeHtml(formatContext(m.contextLength))}</td>
        <td class="right num">${intel !== null ? `<span class="badge badge-indigo">${intel}</span>` : '—'}</td>
        <td class="right num">${val !== null ? `<span style="color:#34D399;font-weight:650;">${val}</span>` : '—'}</td>
      </tr>`;
    })
    .join('\n');

  const bodyHtml = `<section class="hero">
    <div class="container">
      <div class="hero-badge"><span class="pulse-dot"></span> Auto-Synced Daily · ${escapeHtml(formatDateShort(updatedAt))} UTC</div>
      <h1>Live LLM API Pricing, VRAM &amp; Cloud GPU FinOps Calculators</h1>
      <p class="hero-sub">Compare real-time token pricing, prompt caching discounts, batch API savings, and self-hosted GPU break-even costs across <strong>${escapeHtml(models.length)} models</strong>. Updated automatically every day.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#leaderboard">Explore Leaderboard</a>
        <a class="btn btn-secondary" href="${escapeHtml(urlFor('/calculators/llm-vram-gpu-calculator/'))}">VRAM &amp; GPU Calculator</a>
        <a class="btn btn-secondary" href="${escapeHtml(urlFor('/api/models.csv'))}">Download Live CSV</a>
      </div>

      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Models Tracked</div><div class="stat-value">${escapeHtml(models.length)}</div><div class="stat-sub">Live OpenRouter pricing feed</div></div>
        <div class="stat-card"><div class="stat-label">Benchmarked</div><div class="stat-value">${benchmarkedCount}</div><div class="stat-sub">Artificial Analysis Intelligence</div></div>
        <div class="stat-card"><div class="stat-label">Open-Weight</div><div class="stat-value">${openCount}</div><div class="stat-sub">With Q4/FP16 GPU VRAM sizing</div></div>
        <div class="stat-card"><div class="stat-label">Best Value Leader</div><div class="stat-value" style="font-size:1.12rem;">${bestValue ? escapeHtml(shortModelName(bestValue.name)) : '—'}</div><div class="stat-sub">${bestValue ? `Value score ${bestValue.valueScore} (${formatPer1M(bestValue.blendedPer1M)}/1M)` : 'Synced daily'}</div></div>
      </div>

      <div class="calc-shell" id="hero-calc" style="margin-top:24px;">
        <div class="calc-controls">
          <h3 style="margin:0 0 14px;color:#fff;">Monthly API Cost Simulator</h3>
          <div class="control-group"><div class="control-label"><span>Requests / Day</span><span class="control-value" id="hc-rpd-val">10,000/day</span></div><input id="hc-rpd" type="range" min="0" max="12" step="1" value="6" /></div>
          <div class="control-group"><div class="control-label"><span>Avg Input Tokens</span><span class="control-value" id="hc-in-val">1,500 tok</span></div><input id="hc-in" type="range" min="100" max="50000" step="100" value="1500" /></div>
          <div class="control-group"><div class="control-label"><span>Avg Output Tokens</span><span class="control-value" id="hc-out-val">500 tok</span></div><input id="hc-out" type="range" min="50" max="10000" step="50" value="500" /></div>
          <div class="control-group"><div class="control-label"><span>Prompt Cache Hit %</span><span class="control-value" id="hc-cache-val">30%</span></div><input id="hc-cache" type="range" min="0" max="90" step="5" value="30" /></div>
          <label class="toggle-row" for="hc-batch"><span>Enable Batch API (when available)</span><input id="hc-batch" type="checkbox" /></label>
        </div>
        <div class="card">
          <div id="hc-summary" style="display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between;font-size:0.86rem;color:var(--text-muted);margin-bottom:14px;"></div>
          <div class="bar-list" id="hc-bars"></div>
        </div>
      </div>

      <div style="margin-top:14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;background:rgba(16,185,129,0.06);border:1px solid rgba(16,185,129,0.28);border-radius:10px;font-size:0.88rem;">
        <span style="color:var(--text-muted);">Want to automate these savings automatically in your own app or IDE? Run our drop-in local <strong style="color:#fff;">OpenAI-compatible Smart Proxy</strong> with daily auto-synced routing.</span>
        <span style="display:flex;gap:10px;flex-shrink:0;">
          <a href="${escapeHtml(urlFor('/pro-kit/'))}" style="color:#34D399;font-weight:700;">Pro Kit v2.0 →</a>
          <a href="${escapeHtml(urlFor('/docs/'))}" style="color:var(--text-muted);font-weight:600;">Docs</a>
        </span>
      </div>
    </div>
  </section>

  <div class="container">
    ${renderAdSlot(ctx, 'home-mid')}

    <section class="section" id="leaderboard">
      <div class="section-head">
        <div>
          <h2>LLM Pricing &amp; Intelligence Leaderboard</h2>
          <p class="section-desc">Top ${priorityModels.length} priority models sorted by intelligence &amp; provider coverage. Click any column header to sort.</p>
        </div>
        <span id="lb-count" style="font-size:0.82rem;color:var(--text-dim);">${priorityModels.length} models shown</span>
      </div>
      <div class="table-toolbar">
        <div class="filter-tabs">
          <button class="tab-btn active" type="button" data-lb-filter="all">All</button>
          <button class="tab-btn" type="button" data-lb-filter="value">Best Value</button>
          <button class="tab-btn" type="button" data-lb-filter="bench">Benchmarked</button>
          <button class="tab-btn" type="button" data-lb-filter="open">Open-Weight</button>
          <button class="tab-btn" type="button" data-lb-filter="vision">Multimodal</button>
          <button class="tab-btn" type="button" data-lb-filter="ctx1m">1M+ Context</button>
        </div>
        <input class="search-box" type="search" id="lb-search" placeholder="Search model or provider..." aria-label="Search models" />
      </div>
      <div class="table-wrap">
        <table id="leaderboard-table">
          <thead>
            <tr>
              <th>Model</th>
              <th class="right sortable" data-sort="input">Input / 1M ↕</th>
              <th class="right sortable" data-sort="output">Output / 1M ↕</th>
              <th class="right sortable" data-sort="blended">Blended / 1M ↕</th>
              <th class="right">Cache Read</th>
              <th class="right sortable" data-sort="ctx">Context ↕</th>
              <th class="right sortable" data-sort="intel">Intel ↕</th>
              <th class="right sortable" data-sort="value">Value ↕</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <h2>8 Specialized FinOps Workload Calculators</h2>
          <p class="section-desc">Model real-world RAG chatbots, coding agents, VRAM sizing, VPS automation, and AI SaaS gross margins.</p>
        </div>
        <a href="${escapeHtml(urlFor('/calculators/'))}" style="font-size:0.88rem;font-weight:600;">View all calculators →</a>
      </div>
      <div class="grid-4">
        ${CALCULATOR_META.map(
          (c) => `<a class="card card-hover" href="${escapeHtml(urlFor(`/calculators/${c.slug}/`))}" style="padding:16px;color:inherit;display:flex;flex-direction:column;gap:6px;">
          <span class="badge badge-indigo" style="align-self:flex-start;">${escapeHtml(c.tag)}</span>
          <strong style="color:#fff;font-size:0.95rem;">${escapeHtml(c.shortTitle)}</strong>
          <span style="font-size:0.8rem;color:var(--text-muted);">${escapeHtml(c.desc.slice(0, 78))}...</span>
        </a>`
        ).join('\n')}
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <h2>Popular Head-to-Head Comparisons</h2>
          <p class="section-desc">Side-by-side live cost, caching, context window, and intelligence match-ups.</p>
        </div>
        <a href="${escapeHtml(urlFor('/compare/'))}" style="font-size:0.88rem;font-weight:600;">Compare any 2 models →</a>
      </div>
      <div class="link-chip-grid">
        ${topPairs
          .slice(0, 12)
          .map(
            (p) => `<a class="link-chip" href="${escapeHtml(urlFor(`/compare/${p.slug}/`))}">
            <span>${escapeHtml(shortModelName(p.a.name))} vs ${escapeHtml(shortModelName(p.b.name))}</span>
            <span class="sub">Calc →</span>
          </a>`
          )
          .join('\n')}
      </div>
    </section>

    <section class="section">
      ${renderProKitBanner(ctx)}
    </section>
  </div>`;

  return renderLayout({
    title: 'TokenMeter — Live LLM API Pricing, VRAM & Cloud GPU Calculators',
    description: `Live daily-updated pricing leaderboard, cost calculators, prompt caching simulators, and GPU VRAM sizing for ${models.length} AI models including OpenAI, Anthropic, Google, DeepSeek, Mistral, and Meta.`,
    canonicalPath: '/',
    activeNav: 'home',
    bodyHtml,
    ctx,
    pageData: { heroModels: heroSlim },
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: ctx.siteConfig.siteName,
        url: ctx.fullUrlFor('/'),
        description: ctx.siteConfig.tagline,
      },
    ],
  });
}

function renderModelsHub(ctx) {
  const { priorityModels, urlFor } = ctx;
  const byProvider = new Map();
  for (const m of priorityModels) {
    if (!byProvider.has(m.provider)) byProvider.set(m.provider, []);
    byProvider.get(m.provider).push(m);
  }
  const sections = [...byProvider.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .map(
      ([prov, list]) => `<section class="section">
        <h2>${escapeHtml(prov)} <span style="color:var(--text-dim);font-size:0.9rem;font-weight:500;">(${list.length})</span></h2>
        <div class="link-chip-grid">
          ${list
            .map(
              (m) => `<a class="link-chip" href="${escapeHtml(urlFor(`/models/${m.slug}/`))}">
              <span>${escapeHtml(shortModelName(m.name))}</span>
              <span class="sub num">${escapeHtml(formatPer1M(m.blendedPer1M))}/1M</span>
            </a>`
            )
            .join('\n')}
        </div>
      </section>`
    )
    .join('\n');

  const bodyHtml = `<div class="container">
    ${renderBreadcrumbs([{ label: 'Home', href: '/' }, { label: 'Models' }], urlFor)}
    <h1>All Tracked LLM Pricing &amp; VRAM Calculators</h1>
    <p class="hero-sub">Browse dedicated FinOps cost calculators for ${priorityModels.length} leading proprietary and open-weight models, synced daily from live API pricing.</p>
    ${sections}
    <div class="section">${renderProKitBanner(ctx)}</div>
  </div>`;

  return renderLayout({
    title: 'LLM Pricing Directory — All Models',
    description: `Browse live API pricing, caching discounts, and GPU VRAM calculators for ${priorityModels.length} top LLMs across OpenAI, Anthropic, Google, DeepSeek, Mistral, Meta, and Qwen.`,
    canonicalPath: '/models/',
    activeNav: 'models',
    bodyHtml,
    ctx,
  });
}

function renderModelDetail(m, ctx, allPairs) {
  const sName = shortModelName(m.name);
  const alts = ctx.priorityModels
    .filter((x) => x.slug !== m.slug)
    .sort((a, b) => {
      const aIntel = a.benchmarks.intelligenceIndex ?? -1;
      const bIntel = b.benchmarks.intelligenceIndex ?? -1;
      const mIntel = m.benchmarks.intelligenceIndex ?? 0;
      if (mIntel > 0 && (aIntel > 0 || bIntel > 0)) {
        return Math.abs(aIntel - mIntel) - Math.abs(bIntel - mIntel);
      }
      return Math.abs(a.blendedPer1M - m.blendedPer1M) - Math.abs(b.blendedPer1M - m.blendedPer1M);
    })
    .slice(0, 3);

  const gpuTier = m.recommendedGpuId
    ? ctx.gpuBenchmarks.gpus.find((g) => g.id === m.recommendedGpuId)
    : null;

  const modelSlim = {
    slug: m.slug,
    shortName: sName,
    provider: m.provider,
    inputPer1M: m.inputPer1M,
    outputPer1M: m.outputPer1M,
    cacheReadPer1M: m.cacheReadPer1M,
    batchInputPer1M: m.batchInputPer1M,
    batchOutputPer1M: m.batchOutputPer1M,
    contextLength: m.contextLength,
  };
  const altsSlim = alts.map((x) => ({
    slug: x.slug,
    shortName: shortModelName(x.name),
    provider: x.provider,
    inputPer1M: x.inputPer1M,
    outputPer1M: x.outputPer1M,
    cacheReadPer1M: x.cacheReadPer1M,
    batchInputPer1M: x.batchInputPer1M,
    batchOutputPer1M: x.batchOutputPer1M,
    contextLength: x.contextLength,
  }));

  const relatedPairs = allPairs.filter((p) => p.a.slug === m.slug || p.b.slug === m.slug).slice(0, 6);

  const pySnippet = `from openai import OpenAI

client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key="YOUR_API_KEY",
)

response = client.chat.completions.create(
    model="${m.id}",
    messages=[{"role": "user", "content": "Summarize our quarterly FinOps metrics."}],
)
print(response.choices[0].message.content)`;

  const jsSnippet = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

const res = await client.chat.completions.create({
  model: "${m.id}",
  messages: [{ role: "user", content: "Summarize our quarterly FinOps metrics." }],
});
console.log(res.choices[0].message.content);`;

  const faqs = [
    {
      q: `How much does ${sName} API cost per 1M tokens?`,
      a: `${sName} costs ${formatPer1M(m.inputPer1M)} per 1M input tokens and ${formatPer1M(m.outputPer1M)} per 1M output tokens (3:1 blended price: ${formatPer1M(m.blendedPer1M)}/1M).${m.cacheReadPer1M !== null ? ` Prompt cache reads are billed at ${formatPer1M(m.cacheReadPer1M)}/1M.` : ''}`,
    },
    {
      q: `What is the context window of ${sName}?`,
      a: `${sName} supports a context window of up to ${formatNumber(m.contextLength)} tokens (${formatContext(m.contextLength)})${m.maxCompletionTokens ? ` with up to ${formatNumber(m.maxCompletionTokens)} max output tokens` : ''}.`,
    },
    {
      q: m.isOpenWeight
        ? `How much GPU VRAM do I need to self-host ${sName}?`
        : `Can I self-host ${sName} on my own GPU?`,
      a: m.isOpenWeight
        ? `For ${m.paramEstimated ? 'an estimated ' : ''}${m.paramBillions}B parameters, Q4_K_M quantization requires ~${m.vramQ4GB} GB VRAM (recommended: ${m.recommendedGpuName}), while FP16 requires ~${m.vramFP16GB} GB VRAM.`
        : `No. ${sName} is a closed-weight proprietary API model offered by ${m.provider}. For self-hosting, explore open-weight alternatives on the TokenMeter leaderboard.`,
    },
  ];

  const bodyHtml = `<div class="container">
    ${renderBreadcrumbs([
      { label: 'Home', href: '/' },
      { label: 'Models', href: '/models/' },
      { label: sName },
    ], ctx.urlFor)}

    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px;">
      <span class="badge badge-indigo">${escapeHtml(m.provider)}</span>
      ${m.isOpenWeight ? '<span class="badge badge-amber">Open-Weight</span>' : '<span class="badge badge-muted">Proprietary API</span>'}
      ${m.modalities.hasVision ? '<span class="badge badge-emerald">Vision</span>' : ''}
      ${m.modalities.hasReasoning ? '<span class="badge badge-indigo">Reasoning</span>' : ''}
      ${m.benchmarks.intelligenceIndex ? `<span class="badge badge-emerald">Intel ${m.benchmarks.intelligenceIndex}</span>` : ''}
    </div>

    <h1>${escapeHtml(sName)} API Pricing, Cost Calculator${m.isOpenWeight ? ' &amp; GPU VRAM' : ''}</h1>
    <p class="hero-sub">${escapeHtml(m.description || `Live token pricing, caching discounts, context window specs, and interactive monthly cost calculator for ${sName} (${m.id}).`)}</p>

    <div class="stats-grid">
      <div class="stat-card"><div class="stat-label">Input / 1M Tokens</div><div class="stat-value">${escapeHtml(formatPer1M(m.inputPer1M))}</div><div class="stat-sub">Blended 3:1: ${escapeHtml(formatPer1M(m.blendedPer1M))}</div></div>
      <div class="stat-card"><div class="stat-label">Output / 1M Tokens</div><div class="stat-value">${escapeHtml(formatPer1M(m.outputPer1M))}</div><div class="stat-sub">${m.batchOutputPer1M ? `Batch: ${formatPer1M(m.batchOutputPer1M)}/1M` : 'Standard tier'}</div></div>
      <div class="stat-card"><div class="stat-label">Cache Read / 1M</div><div class="stat-value">${escapeHtml(formatPer1M(m.cacheReadPer1M))}</div><div class="stat-sub">${m.cacheReadPer1M !== null ? `${Math.round((1 - m.cacheReadPer1M / Math.max(m.inputPer1M, 0.0001)) * 100)}% off input` : 'Not separately priced'}</div></div>
      <div class="stat-card"><div class="stat-label">Context Window</div><div class="stat-value">${escapeHtml(formatContext(m.contextLength))}</div><div class="stat-sub">${m.maxCompletionTokens ? `Max out: ${formatContext(m.maxCompletionTokens)}` : 'Live spec'}</div></div>
    </div>

    <section class="section">
      <h2>Interactive Monthly TCO Calculator</h2>
      <div class="calc-shell" id="model-tco-calc" data-gpu-monthly="${gpuTier ? gpuTier.monthly24x7Usd : 0}" data-gpu-name="${escapeHtml(gpuTier ? gpuTier.name : '')}">
        <div class="calc-controls">
          <div class="control-group"><div class="control-label"><span>Requests / Day</span><span class="control-value" id="mc-rpd-val">5,000/day</span></div><input id="mc-rpd" type="range" min="100" max="200000" step="100" value="5000" /></div>
          <div class="control-group"><div class="control-label"><span>Avg Input Tokens</span><span class="control-value" id="mc-in-val">1,500 tok</span></div><input id="mc-in" type="range" min="100" max="32000" step="100" value="1500" /></div>
          <div class="control-group"><div class="control-label"><span>Avg Output Tokens</span><span class="control-value" id="mc-out-val">500 tok</span></div><input id="mc-out" type="range" min="50" max="8000" step="50" value="500" /></div>
          <div class="control-group"><div class="control-label"><span>Cache Hit Rate</span><span class="control-value" id="mc-cache-val">25%</span></div><input id="mc-cache" type="range" min="0" max="90" step="5" value="25" /></div>
          ${m.batchInputPer1M ? `<label class="toggle-row" for="mc-batch"><span>Use Batch Pricing (${escapeHtml(formatPer1M(m.batchInputPer1M))}/1M)</span><input id="mc-batch" type="checkbox" /></label>` : ''}
        </div>
        <div class="card">
          <div class="result-grid">
            <div class="result-box highlight"><div class="result-k">Estimated Monthly Bill</div><div class="result-v" id="mc-monthly">—</div></div>
            <div class="result-box"><div class="result-k">Annualized Run-Rate</div><div class="result-v" id="mc-annual">—</div></div>
            <div class="result-box"><div class="result-k">Cost / Request</div><div class="result-v" id="mc-per-req">—</div></div>
          </div>
          ${gpuTier ? `<p id="mc-breakeven" style="font-size:0.9rem;color:var(--text-muted);background:var(--bg-elevated);padding:10px 12px;border-radius:8px;border:1px solid var(--border);margin:0 0 14px;"></p>` : ''}
          <h3 style="font-size:0.95rem;margin:0 0 10px;">Closest Alternatives (Same Workload)</h3>
          <div class="bar-list" id="mc-alt-bars"></div>
        </div>
      </div>
    </section>

    ${m.isOpenWeight && gpuTier ? `
    <section class="section">
      <h2>Self-Hosting VRAM &amp; Cloud GPU Recommendations</h2>
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Parameters${m.paramEstimated ? ' (Est.)' : ''}</div><div class="stat-value">${m.paramBillions}B</div><div class="stat-sub">${m.huggingFaceId ? escapeHtml(m.huggingFaceId) : 'Open-weight release'}</div></div>
        <div class="stat-card"><div class="stat-label">Q4_K_M VRAM</div><div class="stat-value">${m.vramQ4GB} GB</div><div class="stat-sub">Recommended for prod</div></div>
        <div class="stat-card"><div class="stat-label">FP16 VRAM</div><div class="stat-value">${m.vramFP16GB} GB</div><div class="stat-sub">Full 16-bit weights</div></div>
        <div class="stat-card"><div class="stat-label">Best GPU Tier</div><div class="stat-value" style="font-size:1.15rem;">${escapeHtml(gpuTier.shortName)}</div><div class="stat-sub">$${gpuTier.hourlyUsd.toFixed(2)}/hr · $${gpuTier.monthly24x7Usd}/mo</div></div>
      </div>
      ${renderGpuAffiliateGrid(ctx, ['runpod', 'vultr', 'digitalocean'])}
    </section>` : ''}

    <section class="section">
      <h2>Quick Start Code (OpenAI-Compatible SDK)</h2>
      <div class="grid-2">
        <div class="code-block">
          <div class="code-head"><span>Python</span><button class="copy-btn" type="button" data-copy-target="py-${escapeHtml(m.slug)}">Copy</button></div>
          <pre id="py-${escapeHtml(m.slug)}">${escapeHtml(pySnippet)}</pre>
        </div>
        <div class="code-block">
          <div class="code-head"><span>Node.js (ESM)</span><button class="copy-btn" type="button" data-copy-target="js-${escapeHtml(m.slug)}">Copy</button></div>
          <pre id="js-${escapeHtml(m.slug)}">${escapeHtml(jsSnippet)}</pre>
        </div>
      </div>
    </section>

    <section class="section">${renderProKitBanner(ctx, true)}</section>

    ${relatedPairs.length ? `<section class="section">
      <h2>Head-to-Head Comparisons for ${escapeHtml(sName)}</h2>
      <div class="link-chip-grid">
        ${relatedPairs
          .map(
            (p) => `<a class="link-chip" href="${escapeHtml(ctx.urlFor(`/compare/${p.slug}/`))}">
            <span>${escapeHtml(shortModelName(p.a.name))} vs ${escapeHtml(shortModelName(p.b.name))}</span>
            <span class="sub">Compare →</span>
          </a>`
          )
          .join('\n')}
      </div>
    </section>` : ''}

    ${renderFaqSection(faqs)}
  </div>`;

  return renderLayout({
    title: `${sName} API Pricing & Cost Calculator`,
    description: `${sName} costs ${formatPer1M(m.inputPer1M)} input / ${formatPer1M(m.outputPer1M)} output per 1M tokens (${formatContext(m.contextLength)} context). Live monthly cost calculator${m.isOpenWeight ? `, VRAM sizing (~${m.vramQ4GB}GB Q4)` : ''}, and alternatives.`,
    canonicalPath: `/models/${m.slug}/`,
    activeNav: 'models',
    bodyHtml,
    ctx,
    pageData: { model: modelSlim, alts: altsSlim },
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: `${sName} (${m.provider})`,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Cloud API',
        offers: {
          '@type': 'Offer',
          price: String(m.blendedPer1M),
          priceCurrency: 'USD',
          description: 'Blended price per 1M tokens (3:1 input:output ratio)',
        },
      },
      makeFaqJsonLd(faqs),
    ],
  });
}

function generateRouterTiers(models, updatedAt) {
  const toEntry = (m) => ({
    id: m.id,
    name: shortModelName(m.name),
    provider: m.provider,
    inputPer1M: m.inputPer1M,
    outputPer1M: m.outputPer1M,
    blendedPer1M: m.blendedPer1M,
    cacheReadPer1M: m.cacheReadPer1M,
    batchInputPer1M: m.batchInputPer1M,
    batchOutputPer1M: m.batchOutputPer1M,
    contextLength: m.contextLength,
    intelligenceIndex: m.benchmarks.intelligenceIndex,
    codingIndex: m.benchmarks.codingIndex,
    valueScore: m.valueScore,
  });

  const pickTop = (list, n = 3) => {
    const out = [];
    const seen = new Set();
    for (const m of list) {
      if (seen.has(m.id)) continue;
      seen.add(m.id);
      out.push(toEntry(m));
      if (out.length >= n) break;
    }
    return out;
  };

  const cheap = pickTop(
    [...models]
      .filter((m) => m.blendedPer1M <= 0.25)
      .sort((a, b) => (b.valueScore ?? 0) - (a.valueScore ?? 0) || a.blendedPer1M - b.blendedPer1M)
  );
  const balanced = pickTop(
    [...models]
      .filter((m) => m.blendedPer1M > 0.25 && m.blendedPer1M <= 2.5)
      .sort(
        (a, b) =>
          (b.benchmarks.intelligenceIndex ?? 0) - (a.benchmarks.intelligenceIndex ?? 0) ||
          (b.valueScore ?? 0) - (a.valueScore ?? 0) ||
          a.blendedPer1M - b.blendedPer1M
      )
  );
  const frontier = pickTop(
    [...models].sort(
      (a, b) =>
        (b.benchmarks.intelligenceIndex ?? 0) - (a.benchmarks.intelligenceIndex ?? 0) ||
        a.blendedPer1M - b.blendedPer1M
    )
  );
  const coding = pickTop(
    [...models].sort(
      (a, b) =>
        (b.benchmarks.codingIndex ?? -1) - (a.benchmarks.codingIndex ?? -1) ||
        (b.benchmarks.intelligenceIndex ?? 0) - (a.benchmarks.intelligenceIndex ?? 0) ||
        a.blendedPer1M - b.blendedPer1M
    )
  );
  const pickDiverse = (list) => {
    const out = [];
    const seen = new Set();
    const add = (m) => {
      if (!m || seen.has(m.id)) return;
      seen.add(m.id);
      out.push(toEntry(m));
    };
    const byVal = [...list].sort((a, b) => (b.valueScore ?? 0) - (a.valueScore ?? 0) || a.blendedPer1M - b.blendedPer1M);
    const byIntel = [...list].sort((a, b) => (b.benchmarks.intelligenceIndex ?? 0) - (a.benchmarks.intelligenceIndex ?? 0) || a.blendedPer1M - b.blendedPer1M);
    add(byVal[0]);
    add(byIntel[0]);
    add(byVal.find((m) => m.blendedPer1M > 0.2 && m.blendedPer1M <= 3.0) || byVal[1] || byIntel[1]);
    return out.slice(0, 3);
  };

  const vision = pickDiverse(models.filter((m) => m.modalities.hasVision));
  const longContext = pickDiverse(models.filter((m) => m.contextLength >= 1000000));

  const pricing = {};
  for (const m of models) {
    pricing[m.id] = {
      in: m.inputPer1M,
      out: m.outputPer1M,
      cache: m.cacheReadPer1M,
      batchIn: m.batchInputPer1M,
      batchOut: m.batchOutputPer1M,
    };
  }

  return {
    schemaVersion: '2.0',
    updatedAt,
    source: 'https://jack36631106.github.io/tokenmeter/api/router-tiers.json',
    totalModels: models.length,
    tiers: {
      cheap,
      balanced,
      frontier,
      coding,
      vision,
      long_context: longContext,
    },
    pricing,
  };
}

function generateKitManifest(ctx) {
  return {
    kitVersion: '2.0.0',
    updatedAt: ctx.updatedAt,
    tiersUrl: ctx.fullUrlFor('/api/router-tiers.json'),
    modelsUrl: ctx.fullUrlFor('/api/models.json'),
    csvUrl: ctx.fullUrlFor('/api/models.csv'),
    docsUrl: ctx.fullUrlFor('/docs/'),
    securityUrl: ctx.fullUrlFor('/security/'),
    checkoutUrl: ctx.monetization?.proKit?.checkoutUrl || ctx.fullUrlFor('/pro-kit/'),
    changelog: [
      {
        version: '2.0.0',
        date: '2026-12-27',
        notes: [
          'Added drop-in local OpenAI-compatible smart proxy with SSE streaming and live telemetry dashboard',
          'Added daily cloud auto-sync for 6-tier optimal routing table and 320+ model live price map',
          'Upgraded Python SDK to zero-dependency HTTPS client with streaming, cache, and persistent budget guard',
          'Upgraded FinOps Log Auditor to parse OpenRouter CSV and JSONL logs and export Executive HTML reports',
          'Added unified CLI (doctor, sync, route, audit, proxy), TypeScript declarations, formula spreadsheet, and automated self-tests',
        ],
      },
    ],
  };
}

function renderDocsPage(ctx) {
  const bodyHtml = `<div class="container prose">
    ${renderBreadcrumbs([{ label: 'Home', href: '/' }, { label: 'Documentation' }], ctx.urlFor)}
    <span class="badge badge-indigo" style="margin-bottom:8px;">Pro Kit v2.0 · 24/7 Self-Service Portal</span>
    <h1>TokenMeter FinOps Pro Kit Documentation</h1>
    <p class="hero-sub">Zero-dependency setup guide for the local OpenAI-compatible smart proxy, daily cloud-synced Node.js/Python routers, and multi-format log auditor.</p>

    <h2>1. Quick Start (60 Seconds)</h2>
    <div class="code-block"><div class="code-head"><span>Terminal (Node.js &gt;= 20 or Python &gt;= 3.10)</span></div>
      <pre>unzip llm-finops-pro-kit-v1.zip -d tokenmeter-pro
cd tokenmeter-pro
node tests/run-kit-tests.mjs       # Runs full offline test suite
node cli/tokenmeter.mjs doctor     # Checks runtime, live cloud sync &amp; API key
node cli/tokenmeter.mjs sync       # Pulls latest daily routing table &amp; pricing</pre>
    </div>

    <h2>2. Drop-In Local OpenAI-Compatible Smart Proxy</h2>
    <p>Keep your existing OpenAI SDK, LangChain, Vercel AI SDK, Cursor, or Cline code unchanged — just point <code>baseURL</code> at your local proxy on <code>http://127.0.0.1:8787/v1</code> and pass <code>model: "auto"</code> (or <code>tokenmeter/cheap</code>, <code>tokenmeter/coding</code>, <code>tokenmeter/vision</code>, <code>tokenmeter/frontier</code>):</p>
    <div class="code-block"><div class="code-head"><span>Start proxy &amp; open live dashboard</span></div>
      <pre>export OPENROUTER_API_KEY="your-key"
node cli/tokenmeter.mjs proxy --port 8787
# Open http://127.0.0.1:8787/dashboard in your browser</pre>
    </div>
    <p>For Docker / team deployments, edit <code>docker-compose.yml</code>, set <code>TOKENMETER_PROXY_TOKEN</code>, and run <code>docker compose up -d</code>. Non-loopback bindings require an auth token by default to protect your API key.</p>

    <h2>3. How Daily Autonomous Cloud Upgrades Work</h2>
    <p>Every day at <strong>02:15 UTC</strong>, TokenMeter updates two open, cache-friendly endpoints automatically:</p>
    <ul>
      <li><a href="${escapeHtml(ctx.urlFor('/api/router-tiers.json'))}"><code>/api/router-tiers.json</code></a> — Fresh optimal primary + fallback models for all 6 tiers (<code>cheap</code>, <code>balanced</code>, <code>frontier</code>, <code>coding</code>, <code>vision</code>, <code>long_context</code>) plus live pricing for ${ctx.totalModels} models.</li>
      <li><a href="${escapeHtml(ctx.urlFor('/api/kit-manifest.json'))}"><code>/api/kit-manifest.json</code></a> — Latest kit version manifest and changelog checked by <code>tokenmeter doctor</code>.</li>
    </ul>
    <p>Both the Node.js and Python routers cache the synced table in <code>~/.tokenmeter/router-tiers.json</code> (24h TTL) and seamlessly fall back to the bundled snapshot if offline.</p>

    <h2>4. Multi-Format FinOps Log Auditor (CSV / JSONL → HTML Report)</h2>
    <div class="code-block"><div class="code-head"><span>Generate Executive HTML Audit Report</span></div>
      <pre>node cli/tokenmeter.mjs audit auditor/sample-openrouter.csv --html report.html
node cli/tokenmeter.mjs audit auditor/sample-usage.jsonl --html report.html</pre>
    </div>
    <p>Auto-detects OpenRouter CSV exports, Anthropic/generic CSVs, OpenAI/LiteLLM JSONL logs, and TokenMeter Proxy JSONL logs. Calculates recoverable USD across Tier Routing, Prefix Prompt Caching, Async Batch APIs, and Exact Duplicate Query Caching.</p>

    <h2>5. Self-Service Troubleshooting</h2>
    <ul>
      <li><strong><code>Daily/Monthly budget exceeded</code>:</strong> Check or reset <code>~/.tokenmeter/budget-ledger.json</code>, or raise <code>dailyBudgetUsd</code> / <code>monthlyBudgetUsd</code>.</li>
      <li><strong><code>Proxy refused non-loopback bind</code>:</strong> Keep default <code>127.0.0.1</code> for local apps, or set <code>TOKENMETER_PROXY_TOKEN</code> before binding to <code>0.0.0.0</code>.</li>
      <li><strong><code>Offline / cloud sync failed</code>:</strong> Your router automatically uses <code>router/bundled-tiers.json</code>. Run <code>node cli/tokenmeter.mjs doctor</code> to verify HTTPS connectivity.</li>
      <li><strong>Lost Download / Receipt / Invoice:</strong> All billing, VAT/tax receipts, and instant ZIP re-downloads are handled automatically by Gumroad (check your purchase email receipt).</li>
    </ul>
    <p>Security policy &amp; private bug reporting: <a href="${escapeHtml(ctx.urlFor('/security/'))}">Security &amp; Payment Safety</a>.</p>
  </div>`;

  return renderLayout({
    title: 'Pro Kit Documentation & Self-Service Support',
    description: 'Setup guide, local OpenAI-compatible smart proxy, daily cloud routing sync, FinOps log auditor, Docker guide, and troubleshooting for TokenMeter Pro Kit v2.0.',
    canonicalPath: '/docs/',
    activeNav: 'pro-kit',
    bodyHtml,
    ctx,
  });
}

function renderProKitPage(ctx) {
  const pk = ctx.monetization.proKit || {};
  const hasCheckout = Boolean(pk.checkoutUrl && pk.checkoutUrl.trim());
  const priceDisplay = pk.priceDisplay || '$19';
  const numericPrice = priceDisplay.replace(/[^0-9.]/g, '') || '19.00';

  const bodyHtml = `<div class="container prose">
    ${renderBreadcrumbs([{ label: 'Home', href: '/' }, { label: 'FinOps Pro Kit' }], ctx.urlFor)}
    <span class="badge badge-emerald" style="margin-bottom:8px;">${hasCheckout ? 'v2.0 · Instant Digital Download · MIT Commercial License' : 'Early Access + Free Live Dataset'}</span>
    <h1>${escapeHtml(pk.title || '2027 LLM FinOps & Smart Cost-Router Pro Kit')}</h1>
    <p class="hero-sub">Stop overpaying for simple prompts. Drop in a zero-dependency local OpenAI-compatible smart proxy, daily cloud-synced 6-tier routing SDKs, and a multi-format FinOps log auditor in 10 minutes.</p>

    <div class="card" style="margin:24px 0;border-color:rgba(16,185,129,0.45);">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px;">
        <div>
          <div style="font-size:0.78rem;color:var(--emerald);font-weight:700;text-transform:uppercase;">One-Time Purchase · Lifetime Daily Cloud Updates</div>
          <div style="font-size:2rem;font-weight:800;color:#fff;margin-top:4px;">${hasCheckout ? escapeHtml(priceDisplay) : 'Free Matrix Export'}</div>
          <div style="font-size:0.86rem;color:var(--text-muted);">${hasCheckout ? 'Complete 17-file production bundle (ZIP) · Secured by Gumroad Hosted Checkout.' : 'Download the live daily-synced CSV/JSON pricing matrix free right now.'}</div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          ${
            hasCheckout
              ? `<a class="btn btn-emerald" href="${escapeHtml(pk.checkoutUrl)}" target="_blank" rel="noopener noreferrer" data-verified-external="1">Buy Pro Kit v2.0 — ${escapeHtml(priceDisplay)}</a>
                 <a class="btn btn-secondary" href="${escapeHtml(ctx.urlFor('/docs/'))}">Read v2.0 Docs</a>`
              : `<a class="btn btn-emerald" href="${escapeHtml(ctx.urlFor('/api/models.csv'))}">Download Live CSV</a>
                 <a class="btn btn-secondary" href="${escapeHtml(ctx.urlFor('/api/models.json'))}">Live JSON API</a>`
          }
        </div>
      </div>
    </div>

    <h2>Live Sample Output (Multi-Format Log Auditor)</h2>
    <div class="code-block">
      <div class="code-head"><span>node cli/tokenmeter.mjs audit auditor/sample-openrouter.csv --html report.html</span></div>
      <pre>=== TokenMeter FinOps Audit v2.0 ===
Source:             sample-openrouter.csv (25 records, 138,835 tokens)
Pricing table:      cloud-cache (323 models synced daily)
Sample spend:       $0.7038  (30-day run-rate: $21.11)
--- Recoverable Savings Opportunities ---
1. Tier Routing:      $0.3204 ($9.61/mo)
2. Prompt Caching:    $0.2166 ($6.50/mo)
3. Async Batch API:   $0.2392 ($7.18/mo)
4. Duplicate Cache:   $0.0000 ($0.00/mo)
Estimated Savings:    $16.45/mo (78% bill cut)</pre>
    </div>

    <h2>Exact 17-File Package Manifest (Zero External Dependencies)</h2>
    <div class="table-wrap" style="margin-top:12px;">
      <table>
        <thead><tr><th>Module Path</th><th>Purpose</th></tr></thead>
        <tbody>
          <tr><td><code>proxy/openai-smart-proxy.mjs</code></td><td>Drop-in OpenAI-compatible HTTP proxy (<code>/v1/chat/completions</code>, SSE streaming, live <code>/dashboard</code>)</td></tr>
          <tr><td><code>router/smart-llm-router.mjs</code> + <code>.d.ts</code></td><td>Node.js ESM + TypeScript 6-tier router, budget circuit breaker &amp; SHA-256 response cache</td></tr>
          <tr><td><code>router/smart_llm_router.py</code></td><td>Python 3.10+ stdlib HTTPS router with <code>complete()</code>, <code>stream()</code> &amp; CLI</td></tr>
          <tr><td><code>router/bundled-tiers.json</code></td><td>Offline 6-tier optimal routing table + 320+ live model prices (auto-syncs every 24h)</td></tr>
          <tr><td><code>auditor/finops-log-auditor.mjs</code></td><td>OpenRouter CSV / JSONL parser exporting standalone Executive HTML Audit Reports</td></tr>
          <tr><td><code>cli/tokenmeter.mjs</code></td><td>Unified CLI: <code>doctor</code>, <code>sync</code>, <code>route</code>, <code>audit</code>, <code>proxy</code></td></tr>
          <tr><td><code>spreadsheets/ai-saas-unit-economics-formulas.csv</code></td><td>Dynamic Excel/Sheets formulas + power-user stress test &amp; <code>FORMULA_GUIDE.md</code></td></tr>
          <tr><td><code>prompts/20-token-compression-patterns.md</code></td><td>20 concrete Before/After production prompt &amp; JSON compression blueprints</td></tr>
          <tr><td><code>tests/run-kit-tests.mjs</code></td><td>Automated end-to-end self-test suite verifying Node, Proxy, Cache, Auditor &amp; Python</td></tr>
          <tr><td><code>Dockerfile</code> + <code>docker-compose.yml</code></td><td>One-command auth-protected container deployment</td></tr>
        </tbody>
      </table>
    </div>

    <h2>What's Inside Pro Kit v2.0 (Self-Upgrading Suite)</h2>
    <ul>
      <li><strong>Drop-In Local OpenAI-Compatible Smart Proxy + Live Dashboard</strong> — Point any OpenAI SDK, LangChain, Cursor, or Cline app to <code>http://127.0.0.1:8787/v1</code> with <code>model: "auto"</code>. Includes SSE streaming, auth-protected Docker Compose, failover headers, and a live browser telemetry dashboard.</li>
      <li><strong>Daily Auto-Upgrading Cloud Routing Table</strong> — Automatically syncs optimal primary + fallback models across 6 tiers (<code>cheap</code>, <code>balanced</code>, <code>frontier</code>, <code>coding</code>, <code>vision</code>, <code>long_context</code>) and ${ctx.totalModels}+ live model prices from TokenMeter's daily cloud feed.</li>
      <li><strong>Zero-Dependency Node.js / TypeScript &amp; Python SDKs</strong> — Complete streaming HTTP clients (<code>.mjs</code> + <code>.d.ts</code> + stdlib <code>.py</code>) with persistent daily/monthly USD budget circuit breakers and SHA-256 response caching.</li>
      <li><strong>Multi-Format FinOps Log Auditor → Executive HTML Report</strong> — Parses OpenRouter CSVs, OpenAI/LiteLLM JSONL logs, and proxy logs to quantify Tier Routing, Prompt Caching, Batch API, and Duplicate Query savings in a standalone shareable report.</li>
      <li><strong>Unified CLI (<code>doctor</code>, <code>sync</code>, <code>route</code>, <code>audit</code>, <code>proxy</code>) &amp; Automated Self-Test Suite</strong> — Verified end-to-end across Node.js and Python with zero <code>npm install</code> or <code>pip install</code> required.</li>
      <li><strong>Formula-Driven AI SaaS Unit Economics Sheet &amp; 20 Before/After Compression Blueprints</strong> — Live Excel/Google Sheets formulas plus 300+ lines of concrete prompt compression templates.</li>
    </ul>

    <h2>Autonomous Updates &amp; 24/7 Self-Service Support</h2>
    <p>Pro Kit stays current forever without manual downloads — read the <a href="${escapeHtml(ctx.urlFor('/docs/'))}">v2.0 Documentation &amp; Troubleshooting Portal</a>.</p>

    <h2>Free Open Data Access</h2>
    <p>TokenMeter publishes its normalized daily pricing snapshot openly for developers, researchers, and AI agents:</p>
    <ul>
      <li><a href="${escapeHtml(ctx.urlFor('/api/router-tiers.json'))}">Live Routing Tiers API (/api/router-tiers.json)</a></li>
      <li><a href="${escapeHtml(ctx.urlFor('/api/kit-manifest.json'))}">Kit Update Manifest (/api/kit-manifest.json)</a></li>
      <li><a href="${escapeHtml(ctx.urlFor('/api/models.json'))}">JSON Endpoint (/api/models.json)</a></li>
      <li><a href="${escapeHtml(ctx.urlFor('/api/models.csv'))}">CSV Download (/api/models.csv)</a></li>
      <li><a href="${escapeHtml(ctx.urlFor('/llms.txt'))}">llms.txt Machine-Readable Summary</a></li>
    </ul>
  </div>`;

  return renderLayout({
    title: 'FinOps Pro Kit — Smart LLM Router & Cost Auditor',
    description: 'Cut LLM API bills 40–70% with drop-in Node.js/Python smart model routers, local OpenAI-compatible proxy, CLI token-log auditors, SaaS unit economics formulas, and daily cloud routing updates.',
    canonicalPath: '/pro-kit/',
    activeNav: 'pro-kit',
    bodyHtml,
    ctx,
    jsonLd: hasCheckout
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: pk.title || '2027 LLM FinOps & Smart Cost-Router Pro Kit',
            description: 'Zero-dependency self-upgrading LLM FinOps toolkit featuring a local OpenAI-compatible smart proxy, Node.js/TypeScript & Python streaming SDKs, multi-format CSV/JSONL auditor, formula spreadsheet, and 20 compression blueprints.',
            offers: {
              '@type': 'Offer',
              price: numericPrice,
              priceCurrency: 'USD',
              availability: 'https://schema.org/InStock',
              url: pk.checkoutUrl,
            },
          },
        ]
      : [],
  });
}

function renderAboutPage(ctx) {
  const bodyHtml = `<div class="container prose">
    ${renderBreadcrumbs([{ label: 'Home', href: '/' }, { label: 'About & Methodology' }], ctx.urlFor)}
    <h1>About TokenMeter &amp; Pricing Methodology</h1>
    <p>TokenMeter is an automated developer FinOps reference built to eliminate guesswork in LLM API budgeting, prompt caching ROI, and cloud GPU self-hosting decisions.</p>
    <h2>Data Sources &amp; Refresh Schedule</h2>
    <ul>
      <li><strong>Live Model Pricing:</strong> Automatically synchronized daily at 02:15 UTC from public OpenRouter model endpoints covering ${ctx.totalModels} normalized paid models.</li>
      <li><strong>Blended Price Formula:</strong> Standard 3:1 input-to-output ratio: <code>(Input × 3 + Output) / 4</code> per 1M tokens.</li>
      <li><strong>Value Score:</strong> Computed as <code>Intelligence Index / max(Blended $/1M, $0.025)</code> for models with published Artificial Analysis benchmarks.</li>
      <li><strong>VRAM Estimates:</strong> Q4_K_M estimated as <code>ceil(paramsB × 0.62 + 2.5 GB)</code>; FP16 estimated as <code>ceil(paramsB × 2.15 + 4.0 GB)</code>, plus interactive KV cache modeling per concurrent user.</li>
    </ul>
    <h2>Editorial Independence</h2>
    <p>Pricing and benchmark calculations are deterministic and generated directly from public API telemetry. Partner links never alter leaderboard sorting or calculator outputs.</p>
  </div>`;

  return renderLayout({
    title: 'About & Pricing Methodology',
    description: 'How TokenMeter calculates blended LLM API pricing, Value Scores, prompt caching savings, and open-weight GPU VRAM requirements.',
    canonicalPath: '/about/',
    bodyHtml,
    ctx,
  });
}

function renderPrivacyPage(ctx) {
  const bodyHtml = `<div class="container prose">
    ${renderBreadcrumbs([{ label: 'Home', href: '/' }, { label: 'Privacy Policy' }], ctx.urlFor)}
    <h1>Privacy Policy</h1>
    <p>Last updated: ${escapeHtml(formatDateShort(ctx.updatedAt))}</p>
    <p>TokenMeter is a static, client-side calculator site. All calculator inputs, token volumes, and budget scenarios are processed locally in your browser and are never transmitted to or stored on any backend server operated by TokenMeter.</p>
    <h2>Hosting &amp; Logs</h2>
    <p>This site is hosted on GitHub Pages, which may collect standard technical access logs (such as IP address and user agent) strictly for security and delivery. See GitHub's Privacy Statement for details.</p>
    <h2>Third-Party Links &amp; Advertising</h2>
    <p>Pages may contain links to cloud GPU/VPS providers or optional third-party ad networks (such as Google AdSense or EthicalAds). When clicking external links, those providers operate under their own privacy policies and cookie practices.</p>
    <h2>Cookies</h2>
    <p>TokenMeter itself does not set tracking cookies or sell personal information.</p>
  </div>`;

  return renderLayout({
    title: 'Privacy Policy',
    description: 'TokenMeter privacy policy covering client-side calculation, hosting logs, cookies, and third-party links.',
    canonicalPath: '/privacy/',
    bodyHtml,
    ctx,
  });
}

function renderTermsPage(ctx) {
  const bodyHtml = `<div class="container prose">
    ${renderBreadcrumbs([{ label: 'Home', href: '/' }, { label: 'Terms & Affiliate Disclosure' }], ctx.urlFor)}
    <h1>Terms of Use &amp; Affiliate Disclosure</h1>
    <p>Last updated: ${escapeHtml(formatDateShort(ctx.updatedAt))}</p>
    <h2>Pricing Disclaimer</h2>
    <p>Token prices, context windows, and GPU hourly rates are provided for informational and budgeting purposes only. Always verify current billing rates directly with your API or cloud infrastructure provider before committing production spend.</p>
    <h2>FTC Affiliate Disclosure</h2>
    <p>In accordance with FTC guidelines, some outbound links to cloud GPU and VPS providers (such as RunPod, Vultr, DigitalOcean, or Hostinger) may be affiliate or referral links. If you sign up through a partner link, TokenMeter may earn a commission at zero additional cost to you. Partner status never affects calculator math or ranking order.</p>
    <h2>Limitation of Liability</h2>
    <p>TokenMeter is provided "as is" without warranties of any kind. We are not liable for billing overruns, hardware sizing errors, or business decisions made from estimates on this site.</p>
  </div>`;

  return renderLayout({
    title: 'Terms of Use & Affiliate Disclosure',
    description: 'Terms of service, pricing disclaimer, and FTC affiliate disclosure for TokenMeter.',
    canonicalPath: '/terms/',
    bodyHtml,
    ctx,
  });
}

function render404Page(ctx) {
  const bodyHtml = `<div class="container" style="text-align:center;padding:80px 20px;">
    <span class="badge badge-indigo">404 Not Found</span>
    <h1 style="margin-top:14px;">Page Not Found</h1>
    <p class="hero-sub" style="margin:0 auto 24px;">That model or calculator route doesn't exist — jump back to the live leaderboard or search our calculators.</p>
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
      <a class="btn btn-primary" href="${escapeHtml(ctx.urlFor('/'))}">Back to Leaderboard</a>
      <a class="btn btn-secondary" href="${escapeHtml(ctx.urlFor('/calculators/'))}">Calculators</a>
      <a class="btn btn-secondary" href="${escapeHtml(ctx.urlFor('/compare/'))}">Compare Models</a>
    </div>
  </div>`;

  return renderLayout({
    title: '404 — Page Not Found',
    description: 'The requested TokenMeter page could not be found.',
    canonicalPath: '/404.html',
    bodyHtml,
    ctx,
  });
}

function generateCsv(models) {
  const cols = [
    'id',
    'name',
    'provider',
    'inputPer1M',
    'outputPer1M',
    'blendedPer1M',
    'cacheReadPer1M',
    'batchInputPer1M',
    'batchOutputPer1M',
    'contextLength',
    'isOpenWeight',
    'intelligenceIndex',
    'valueScore',
    'vramQ4GB',
    'recommendedGpuName',
  ];
  const lines = [cols.join(',')];
  for (const m of models) {
    lines.push(
      [
        m.id,
        m.name,
        m.provider,
        m.inputPer1M,
        m.outputPer1M,
        m.blendedPer1M,
        m.cacheReadPer1M,
        m.batchInputPer1M,
        m.batchOutputPer1M,
        m.contextLength,
        m.isOpenWeight,
        m.benchmarks.intelligenceIndex,
        m.valueScore,
        m.vramQ4GB,
        m.recommendedGpuName,
      ]
        .map(csvEscape)
        .join(',')
    );
  }
  return lines.join('\n') + '\n';
}

function generateLlmsTxt(ctx) {
  const topIntel = ctx.models.filter((m) => m.benchmarks.intelligenceIndex !== null).slice(0, 10);
  const topValue = [...ctx.models]
    .filter((m) => m.valueScore !== null)
    .sort((a, b) => b.valueScore - a.valueScore)
    .slice(0, 10);
  const lines = [
    `# ${ctx.siteConfig.siteName}`,
    `> ${ctx.siteConfig.tagline}`,
    ``,
    `Updated: ${ctx.updatedAt}`,
    `Total live paid models tracked: ${ctx.totalModels}`,
    `Homepage: ${ctx.fullUrlFor('/')}`,
    `JSON API: ${ctx.fullUrlFor('/api/models.json')}`,
    `CSV Export: ${ctx.fullUrlFor('/api/models.csv')}`,
    ``,
    `## Top 10 Intelligence Models`,
    ...topIntel.map(
      (m) =>
        `- [${shortModelName(m.name)}](${ctx.fullUrlFor(`/models/${m.slug}/`)}): $${m.inputPer1M}/$${m.outputPer1M} per 1M (blended $${m.blendedPer1M}), ${formatContext(m.contextLength)} ctx, Intel ${m.benchmarks.intelligenceIndex}`
    ),
    ``,
    `## Top 10 Best-Value Models`,
    ...topValue.map(
      (m) =>
        `- [${shortModelName(m.name)}](${ctx.fullUrlFor(`/models/${m.slug}/`)}): Value ${m.valueScore}, $${m.blendedPer1M}/1M blended, Intel ${m.benchmarks.intelligenceIndex}`
    ),
    ``,
    `## Calculators`,
    ...CALCULATOR_META.map((c) => `- [${c.title}](${ctx.fullUrlFor(`/calculators/${c.slug}/`)}): ${c.desc}`),
    ``,
    `## FinOps Pro Kit v2.0 (Drop-In Smart Proxy & Log Auditor)`,
    `- Product overview: ${ctx.fullUrlFor('/pro-kit/')}`,
    `- Documentation & troubleshooting: ${ctx.fullUrlFor('/docs/')}`,
    `- Live routing tiers JSON: ${ctx.fullUrlFor('/api/router-tiers.json')}`,
    ...(ctx.monetization?.proKit?.checkoutUrl ? [`- Instant download (${ctx.monetization.proKit.priceDisplay || '$19'}): ${ctx.monetization.proKit.checkoutUrl}`] : []),
    ``,
    `## VRAM Sizing Formula`,
    `- Q4_K_M VRAM (GB) = ceil(paramsB * 0.62 + 2.5)`,
    `- FP16 VRAM (GB) = ceil(paramsB * 2.15 + 4.0)`,
  ];
  return lines.join('\n') + '\n';
}

function renderSecurityPage(ctx) {
  const bodyHtml = `<div class="container prose">
    ${renderBreadcrumbs([{ label: 'Home', href: '/' }, { label: 'Security & Payment Safety' }], ctx.urlFor)}
    <h1>Security Architecture &amp; Payment Safety</h1>
    <p>TokenMeter is engineered with a zero-attack-surface static architecture designed so neither visitor browsers nor payment flows can be compromised through our site.</p>
    <h2>1. Zero Card Data &amp; PCI-DSS Hosted Checkout Isolation</h2>
    <ul>
      <li><strong>No Backend / No Database:</strong> TokenMeter has zero servers, zero databases, zero user passwords, and zero session cookies to breach.</li>
      <li><strong>Strict Hosted Checkout:</strong> Purchases are never processed on this domain. Checkout buttons redirect exclusively to approved PCI-DSS Level 1 processors (Stripe, Gumroad, Lemon Squeezy, Mianbaoduo, Xiaobot) over HTTPS.</li>
      <li><strong>Anti-Hijacking Domain Allowlist:</strong> Every payment and partner URL is strictly validated against <code>config/security-policy.json</code> at build time, in CI/CD security gates, and again on click inside the browser (blocking non-HTTPS links, embedded credentials, IP literals, and Punycode homographs).</li>
    </ul>
    <h2>2. Browser Exploit Lockdown</h2>
    <ul>
      <li><strong>Strict Content Security Policy (CSP):</strong> Every page enforces <code>script-src 'self'</code>, <code>object-src 'none'</code>, <code>base-uri 'self'</code>, and <code>form-action 'none'</code> with zero inline executable JavaScript.</li>
      <li><strong>Subresource Integrity (SRI):</strong> All CSS and JS assets carry cryptographic <code>sha384-</code> integrity hashes verified by the browser and our CI audit gate.</li>
      <li><strong>XSS &amp; Formula Injection Defense:</strong> All upstream model metadata is stripped of HTML/control characters during ingestion, and CSV exports neutralize spreadsheet formula prefixes.</li>
    </ul>
    <h2>3. Supply-Chain &amp; CI/CD Hardening</h2>
    <ul>
      <li><strong>Immutable Action Pinning:</strong> GitHub Actions workflows are pinned to verified 40-character commit SHAs with <code>persist-credentials: false</code> and least-privilege permissions.</li>
      <li><strong>Automated Security Gate:</strong> Every build runs <code>scripts/security-audit.mjs</code> checking secrets, CSP, SRI, inline JS, private asset isolation, and payment link policy before publishing.</li>
    </ul>
    <h2>Report a Vulnerability</h2>
    <p>If you discover a security issue, please submit a private report via <a href="https://github.com/jack36631106/tokenmeter/security/advisories/new" target="_blank" rel="noopener noreferrer">GitHub Private Vulnerability Reporting</a>. Machine-readable policy: <a href="${escapeHtml(ctx.urlFor('/.well-known/security.txt'))}">/.well-known/security.txt</a>.</p>
  </div>`;

  return renderLayout({
    title: 'Security & Payment Safety',
    description: 'How TokenMeter protects users and payment flows with hosted checkout isolation, strict CSP, SHA-384 SRI, payment allowlisting, and pinned CI/CD security gates.',
    canonicalPath: '/security/',
    bodyHtml,
    ctx,
  });
}

function generateSitemap(sitemapPaths, ctx) {
  const lastmod = ctx.updatedAt.slice(0, 10);
  const urls = sitemapPaths
    .map((p) => {
      const priority = p === '/' ? '1.0' : p.startsWith('/calculators/') ? '0.9' : p.startsWith('/models/') ? '0.8' : '0.7';
      return `  <url><loc>${escapeHtml(ctx.fullUrlFor(p))}</loc><lastmod>${lastmod}</lastmod><priority>${priority}</priority></url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

async function main() {
  const [siteConfig, monetization, securityPolicy, gpuBenchmarks, snapshot] = await Promise.all([
    fs.readFile(path.join(ROOT, 'config', 'site.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(ROOT, 'config', 'monetization.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(ROOT, 'config', 'security-policy.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(ROOT, 'data', 'gpu-benchmarks.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(ROOT, 'data', 'models-snapshot.json'), 'utf8').then(JSON.parse),
  ]);

  // Enforce payment & affiliate HTTPS allowlist policy before generating a single page
  validateMonetizationConfig(monetization, securityPolicy);

  const sriCss = computeSriSha384(SITE_CSS);
  const sriJs = computeSriSha384(CLIENT_JS);
  const cspPolicy = buildCspPolicy(monetization);
  const allowedExternalHosts = [
    ...(securityPolicy.allowedCheckoutDomains || []),
    ...(securityPolicy.allowedAffiliateDomains || []),
  ];

  const { urlFor, fullUrlFor, basePath } = createUrlHelpers(siteConfig);
  const models = snapshot.models || [];
  const priorityModels = selectPriorityModels(models, 140);
  const pairs = buildComparisonPairs(priorityModels);

  const ctx = {
    siteConfig,
    monetization,
    gpuBenchmarks,
    models,
    priorityModels,
    updatedAt: snapshot.updatedAt || new Date().toISOString(),
    totalModels: models.length,
    basePath,
    urlFor,
    fullUrlFor,
    sriCss,
    sriJs,
    cspPolicy,
    allowedExternalHosts,
  };

  // Clean dist/
  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(DIST, { recursive: true });

  // Static assets & meta files
  await writeOut('.nojekyll', '');
  await writeOut(`${siteConfig.indexNowKey}.txt`, siteConfig.indexNowKey);
  await writeOut('assets/style.css', SITE_CSS);
  await writeOut('assets/app.js', CLIENT_JS);
  await writeOut('assets/favicon.svg', FAVICON_SVG);
  await writeOut('api/models.json', JSON.stringify(snapshot, null, 2));
  await writeOut('api/models.csv', generateCsv(models));
  await writeOut('api/router-tiers.json', JSON.stringify(generateRouterTiers(models, ctx.updatedAt), null, 2));
  await writeOut('api/kit-manifest.json', JSON.stringify(generateKitManifest(ctx), null, 2));
  await writeOut('llms.txt', generateLlmsTxt(ctx));
  await writeOut(
    'robots.txt',
    `User-agent: *\nAllow: /\nSitemap: ${fullUrlFor('/sitemap.xml')}\n`
  );
  await writeOut(
    '.well-known/security.txt',
    [
      'Contact: https://github.com/jack36631106/tokenmeter/security/advisories/new',
      'Expires: 2027-12-31T23:59:59.000Z',
      'Preferred-Languages: en, zh',
      `Canonical: ${fullUrlFor('/.well-known/security.txt')}`,
    ].join('\n') + '\n'
  );
  if (monetization?.ads?.adsensePublisherLine?.trim()) {
    await writeOut('ads.txt', monetization.ads.adsensePublisherLine.trim() + '\n');
  }

  const sitemapPaths = ['/'];

  // Homepage
  await writeOut('index.html', renderHomepage(ctx, pairs));

  // Models hub & detail pages
  await writeOut('models/index.html', renderModelsHub(ctx));
  sitemapPaths.push('/models/');
  for (const m of priorityModels) {
    await writeOut(`models/${m.slug}/index.html`, renderModelDetail(m, ctx, pairs));
    sitemapPaths.push(`/models/${m.slug}/`);
  }

  // Compare hub & pair pages
  await writeOut('compare/index.html', renderCompareHub(pairs, ctx));
  sitemapPaths.push('/compare/');
  for (const pair of pairs) {
    const related = pairs.filter(
      (p) => p.slug !== pair.slug && (p.a.slug === pair.a.slug || p.b.slug === pair.b.slug || p.a.slug === pair.b.slug)
    );
    await writeOut(`compare/${pair.slug}/index.html`, renderComparisonPage(pair, related, ctx));
    sitemapPaths.push(`/compare/${pair.slug}/`);
  }

  // Calculators hub & 8 tools
  await writeOut('calculators/index.html', renderCalculatorsHub(ctx));
  sitemapPaths.push('/calculators/');
  for (const calc of CALCULATOR_META) {
    await writeOut(`calculators/${calc.slug}/index.html`, renderCalculatorPage(calc, ctx));
    sitemapPaths.push(`/calculators/${calc.slug}/`);
  }

  // Info & legal pages
  await writeOut('pro-kit/index.html', renderProKitPage(ctx));
  sitemapPaths.push('/pro-kit/');
  await writeOut('docs/index.html', renderDocsPage(ctx));
  sitemapPaths.push('/docs/');
  await writeOut('about/index.html', renderAboutPage(ctx));
  sitemapPaths.push('/about/');
  await writeOut('security/index.html', renderSecurityPage(ctx));
  sitemapPaths.push('/security/');
  await writeOut('privacy/index.html', renderPrivacyPage(ctx));
  sitemapPaths.push('/privacy/');
  await writeOut('terms/index.html', renderTermsPage(ctx));
  sitemapPaths.push('/terms/');
  await writeOut('404.html', render404Page(ctx));

  // Sitemap
  await writeOut('sitemap.xml', generateSitemap(sitemapPaths, ctx));

  console.log(
    `[build-site] Built ${sitemapPaths.length + 1} HTML pages (${priorityModels.length} models, ${pairs.length} comparisons, ${CALCULATOR_META.length} calculators) into dist/`
  );
}

main().catch((err) => {
  console.error('[build-site] Fatal:', err);
  process.exit(1);
});
