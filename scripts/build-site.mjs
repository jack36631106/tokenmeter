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
    codingIndex: m.benchmarks.codingIndex,
    isOpenWeight: m.isOpenWeight,
  }));

  const paretoSlim = priorityModels
    .filter(
      (m) =>
        m.benchmarks.intelligenceIndex !== null ||
        m.benchmarks.codingIndex !== null ||
        m.benchmarks.topArenaElo !== null
    )
    .map((m) => ({
      slug: m.slug,
      shortName: shortModelName(m.name),
      provider: m.provider,
      blendedPer1M: m.blendedPer1M,
      inputPer1M: m.inputPer1M,
      outputPer1M: m.outputPer1M,
      contextLength: m.contextLength,
      isOpenWeight: Boolean(m.isOpenWeight),
      hasTools: Boolean(m.modalities?.hasTools),
      intel: m.benchmarks.intelligenceIndex,
      coding: m.benchmarks.codingIndex,
      elo: m.benchmarks.topArenaElo,
      valueScore: m.valueScore,
    }));

  const providerOptions = [...new Set(priorityModels.map((m) => m.provider))]
    .sort((a, b) => a.localeCompare(b))
    .map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`)
    .join('\n');

  const benchmarkedCount = models.filter((m) => m.benchmarks.intelligenceIndex !== null).length;
  const openCount = models.filter((m) => m.isOpenWeight).length;
  const bestValue = [...models]
    .filter((m) => m.valueScore !== null)
    .sort((a, b) => b.valueScore - a.valueScore)[0];

  const rowsHtml = priorityModels
    .map((m) => {
      const sName = shortModelName(m.name);
      const intel = m.benchmarks.intelligenceIndex;
      const coding = m.benchmarks.codingIndex;
      const val = m.valueScore;
      const hasCache = m.cacheReadPer1M !== null;
      const hasBatch = m.batchInputPer1M !== null;
      const hasTools = Boolean(m.modalities?.hasTools);
      const hasJson = Boolean(m.modalities?.hasStructuredOutputs);
      const hasReasoning = Boolean(m.modalities?.hasReasoning);
      const searchStr = `${m.name} ${m.provider} ${m.id}`.toLowerCase();
      return `<tr data-slug="${escapeHtml(m.slug)}" data-name="${escapeHtml(sName)}" data-provider="${escapeHtml(m.provider)}" data-search="${escapeHtml(searchStr)}" data-open="${m.isOpenWeight ? '1' : '0'}" data-vision="${m.modalities.hasVision ? '1' : '0'}" data-reasoning="${hasReasoning ? '1' : '0'}" data-tools="${hasTools ? '1' : '0'}" data-json="${hasJson ? '1' : '0'}" data-batch="${hasBatch ? '1' : '0'}" data-has-cache="${hasCache ? '1' : '0'}" data-cache="${hasCache ? m.cacheReadPer1M : ''}" data-ctx="${m.contextLength}" data-coding="${coding ?? ''}" data-intel="${intel ?? ''}" data-value="${val ?? ''}" data-input="${m.inputPer1M}" data-output="${m.outputPer1M}" data-blended="${m.blendedPer1M}">
        <td class="cmp-check-cell"><input type="checkbox" data-cmp-check="${escapeHtml(m.slug)}" aria-label="Select ${escapeHtml(sName)} to compare" /></td>
        <th scope="row" class="sticky-col">
          <a class="model-cell-title" href="${escapeHtml(urlFor(`/models/${m.slug}/`))}">${escapeHtml(sName)}</a>
          <span class="model-cell-sub">${escapeHtml(m.provider)}${m.isOpenWeight ? ' · Open-weight' : ''}${m.modalities.hasVision ? ' · Vision' : ''}</span>
        </th>
        <td class="right num">${escapeHtml(formatPer1M(m.inputPer1M))}</td>
        <td class="right num">${escapeHtml(formatPer1M(m.outputPer1M))}</td>
        <td class="right num text-strong">${escapeHtml(formatPer1M(m.blendedPer1M))}</td>
        <td class="right num">${escapeHtml(formatPer1M(m.cacheReadPer1M))}</td>
        <td class="right num">${escapeHtml(formatContext(m.contextLength))}</td>
        <td class="right num">${coding !== null ? coding : '—'}</td>
        <td class="right num">${intel !== null ? intel : '—'}</td>
        <td class="right num">${val !== null ? `<span class="text-signal">${val}</span>` : '—'}</td>
      </tr>`;
    })
    .join('\n');

  const bodyHtml = `<section class="hero">
    <div class="container">
      <h1>LLM API pricing and real workload math.</h1>
      <p class="hero-sub">Per-million list rates hide multi-turn context growth and cache misses. Model your actual monthly spend across ${escapeHtml(models.length)} OpenRouter endpoints synced daily at 02:15 UTC.</p>

      <div class="workflow-stepper" aria-label="Recommended workflow">
        <div class="workflow-step"><strong>1. Set baseline traffic</strong><span>Pick a preset or paste a real prompt to measure tokens.</span></div>
        <div class="workflow-step"><strong>2. Test a 2-tier routing split</strong><span>Move routine classification or FAQ turns onto a sub-$0.30/1M model.</span></div>
        <div class="workflow-step"><strong>3. Audit logs or export config</strong><span>Check a 20-row usage log sample or export your routing policy.</span></div>
      </div>

      <div class="calc-shell" id="hero-calc">
        <div class="calc-controls">
          <h2 style="font-size:1.0625rem;margin:0 0 12px;">Workload cost simulator</h2>
          <div class="preset-row" role="group" aria-label="Workload presets">
            <button class="preset-btn active" type="button" data-preset="chat">Chat</button>
            <button class="preset-btn" type="button" data-preset="rag">RAG</button>
            <button class="preset-btn" type="button" data-preset="agent">Agent</button>
            <button class="preset-btn" type="button" data-preset="batch">Batch</button>
          </div>
          <div class="control-group"><div class="control-label"><span>Tasks per day</span><span class="control-value" id="hc-rpd-val">10,000/day</span></div><input id="hc-rpd" type="range" min="0" max="12" step="1" value="6" /></div>
          <div class="control-group"><div class="control-label"><span>Turns / agent steps</span><span class="control-value" id="hc-turns-val">1 turn</span></div><input id="hc-turns" type="range" min="1" max="20" step="1" value="1" /></div>
          <div class="control-group"><div class="control-label"><span>Base input tokens</span><span class="control-value" id="hc-in-val">1,500 tok</span></div><input id="hc-in" type="range" min="100" max="50000" step="100" value="1500" /></div>
          <div class="control-group"><div class="control-label"><span>Output tokens / turn</span><span class="control-value" id="hc-out-val">500 tok</span></div><input id="hc-out" type="range" min="50" max="10000" step="50" value="500" /></div>
          <div class="control-group"><div class="control-label"><span>Prompt cache hit rate</span><span class="control-value" id="hc-cache-val">30%</span></div><input id="hc-cache" type="range" min="0" max="95" step="5" value="30" /></div>
          <div class="control-group"><div class="control-label"><span>Send routine turns to fast tier</span><span class="control-value" id="hc-split-val">60%</span></div><input id="hc-split" type="range" min="0" max="85" step="5" value="60" /></div>
          <label class="toggle-row" for="hc-batch"><span>Use Batch pricing when offered</span><input id="hc-batch" type="checkbox" /></label>
          <details class="prompt-drawer">
            <summary>Measure a prompt locally</summary>
            <textarea class="prompt-box" id="hc-prompt-text" placeholder="Paste a system prompt or JSON tool schema to estimate tokens locally…"></textarea>
            <div class="prompt-stats">
              <span id="hc-prompt-stats">0 tokens · 0 chars</span>
              <button class="btn btn-secondary btn-xs" type="button" id="hc-apply-tokens">Use token count</button>
            </div>
          </details>
        </div>
        <div class="card">
          <div class="calc-head-bar">
            <div class="unit-seg" role="group" aria-label="Cost display unit">
              <button class="unit-btn active" type="button" data-unit="monthly">Monthly</button>
              <button class="unit-btn" type="button" data-unit="per1k">Per 1K tasks</button>
              <button class="unit-btn" type="button" data-unit="perDollar">Tasks / $1</button>
            </div>
            <div class="util-actions">
              <button class="btn btn-secondary btn-xs" type="button" id="hc-share-btn">Copy link</button>
              <button class="btn btn-primary btn-xs" type="button" id="hc-export-gate">Routing setup &amp; summary</button>
            </div>
          </div>
          <p class="calc-summary" id="hc-summary">Calculating live model costs…</p>
          <div class="bar-list" id="hc-bars"></div>
          <div class="guidance-callout" id="hc-guidance">Adjust the workload sliders to see whether staying on one API, adding 2-tier routing, or checking GPU break-even makes sense.</div>
        </div>
      </div>

      <div class="ledger-strip">
        <div class="ledger-metrics">
          <span><strong>${escapeHtml(models.length)}</strong> paid endpoints</span>
          <span><strong>${benchmarkedCount}</strong> benchmarked</span>
          <span><strong>${openCount}</strong> open-weight</span>
          <span>${bestValue ? `Lowest $/point: <strong>${escapeHtml(shortModelName(bestValue.name))}</strong> (${formatPer1M(bestValue.blendedPer1M)}/1M)` : ''}</span>
        </div>
        <span class="text-dim" style="font-size:0.875rem;">Updated ${escapeHtml(formatDateShort(updatedAt))} UTC · <a href="${escapeHtml(urlFor('/api/models.csv'))}">Download CSV</a></span>
      </div>

      <div class="inline-note">
        <span>Have an OpenRouter CSV or OpenAI/LiteLLM JSONL export? Inspect wasted frontier calls locally before changing code.</span>
        <span class="inline-note-actions">
          <a href="${escapeHtml(urlFor('/pro-kit/#log-auditor'))}">Run 20-row log audit</a>
          <a href="${escapeHtml(urlFor('/models/'))}" class="text-muted">Browse defaults</a>
        </span>
      </div>
    </div>
  </section>

  <div class="container">
    ${renderAdSlot(ctx, 'home-mid')}

    <section class="section" id="value-frontier">
      <div class="section-head">
        <div>
          <h2>Benchmark score vs. token price</h2>
          <p class="section-desc">Log-scale blended price (3:1 input to output) against published scores. The dashed line marks the cheapest model at each quality level.</p>
        </div>
      </div>
      <div class="pareto-card">
        <div class="pareto-toolbar">
          <div class="pareto-group" role="group" aria-label="Benchmark metric">
            <button class="preset-btn active" type="button" data-pareto-metric="intel">Intelligence</button>
            <button class="preset-btn" type="button" data-pareto-metric="coding">Coding Agent</button>
            <button class="preset-btn" type="button" data-pareto-metric="elo">Arena Elo</button>
          </div>
          <div class="pareto-group" role="group" aria-label="Model scope">
            <button class="preset-btn active" type="button" data-pareto-scope="all">All models</button>
            <button class="preset-btn" type="button" data-pareto-scope="open">Open-weight</button>
            <button class="preset-btn" type="button" data-pareto-scope="tools">Tool calling</button>
          </div>
        </div>
        <div class="pareto-svg-wrap" id="pareto-svg-wrap" role="img" aria-label="Scatter plot comparing model benchmark scores against blended price per million tokens"></div>
        <div class="pareto-legend">
          <span class="pareto-legend-item"><span class="legend-swatch frontier"></span>Pareto frontier</span>
          <span class="pareto-legend-item"><span class="legend-swatch"></span>Standard model</span>
          <span class="pareto-legend-item"><span class="legend-swatch open"></span>Outlined ring = open-weight</span>
        </div>
        <div class="pareto-readout" id="pareto-readout">Select or hover any point to inspect cost efficiency and pin to compare.</div>
      </div>
    </section>

    <section class="section" id="leaderboard">
      <div class="section-head">
        <div>
          <h2 id="lb-heading">Pricing and intelligence table</h2>
          <p class="section-desc">Top ${priorityModels.length} tracked models. Check up to 3 models to compare side-by-side.</p>
        </div>
        <span id="lb-count" class="text-dim" style="font-size:0.875rem;">Showing ${priorityModels.length} of ${priorityModels.length} models</span>
      </div>
      <div class="table-toolbar">
        <div class="filter-tabs-row">
          <div class="filter-tabs" role="tablist" aria-label="Filter models">
            <button class="tab-btn active" type="button" data-lb-filter="all">All</button>
            <button class="tab-btn" type="button" data-lb-filter="value">Best value</button>
            <button class="tab-btn" type="button" data-lb-filter="coding">Coding</button>
            <button class="tab-btn" type="button" data-lb-filter="reasoning">Reasoning</button>
            <button class="tab-btn" type="button" data-lb-filter="open">Open-weight</button>
            <button class="tab-btn" type="button" data-lb-filter="vision">Vision</button>
            <button class="tab-btn" type="button" data-lb-filter="batch">Batch</button>
            <button class="tab-btn" type="button" data-lb-filter="ctx1m">1M+ ctx</button>
            <button class="tab-btn" type="button" data-lb-filter="under1">Under $1</button>
          </div>
        </div>
        <div class="toolbar-controls">
          <div class="toolbar-selects">
            <select class="toolbar-select" id="lb-provider" aria-label="Filter by provider">
              <option value="all">All providers</option>
              ${providerOptions}
            </select>
            <select class="toolbar-select" id="lb-cap" aria-label="Filter by capability">
              <option value="all">All capabilities</option>
              <option value="tools">Tool calling</option>
              <option value="json">Structured JSON</option>
              <option value="cache">Prompt caching</option>
            </select>
          </div>
          <input class="search-box" type="search" id="lb-search" placeholder="Filter model or provider (/)" aria-label="Filter models" />
        </div>
      </div>
      <div id="lb-sort-status" class="sr-only" role="status" aria-live="polite"></div>
      <div class="table-wrap table-wrap-sticky" tabindex="0" role="region" aria-labelledby="lb-heading">
        <table id="leaderboard-table">
          <caption class="sr-only">Live LLM API pricing, context length, coding agent index, intelligence index, and value scores</caption>
          <thead>
            <tr>
              <th scope="col" class="cmp-check-cell"><span class="sr-only">Compare</span></th>
              <th scope="col" class="sticky-col">Model</th>
              <th scope="col" class="right"><button type="button" class="th-sort-btn" data-sort="input" aria-description="Sortable">Input / 1M<span class="sort-glyph" aria-hidden="true"></span></button></th>
              <th scope="col" class="right"><button type="button" class="th-sort-btn" data-sort="output" aria-description="Sortable">Output / 1M<span class="sort-glyph" aria-hidden="true"></span></button></th>
              <th scope="col" class="right"><button type="button" class="th-sort-btn" data-sort="blended" aria-description="Sortable">Blended / 1M<span class="sort-glyph" aria-hidden="true"></span></button></th>
              <th scope="col" class="right"><button type="button" class="th-sort-btn" data-sort="cache" aria-description="Sortable">Cache read<span class="sort-glyph" aria-hidden="true"></span></button></th>
              <th scope="col" class="right"><button type="button" class="th-sort-btn" data-sort="ctx" aria-description="Sortable">Context<span class="sort-glyph" aria-hidden="true"></span></button></th>
              <th scope="col" class="right"><button type="button" class="th-sort-btn" data-sort="coding" aria-description="Sortable">Coding<span class="sort-glyph" aria-hidden="true"></span></button></th>
              <th scope="col" class="right" aria-sort="descending"><button type="button" class="th-sort-btn" data-sort="intel" aria-description="Sortable">Intelligence<span class="sort-glyph" aria-hidden="true"></span></button></th>
              <th scope="col" class="right"><button type="button" class="th-sort-btn" data-sort="value" aria-description="Sortable">Value<span class="sort-glyph" aria-hidden="true"></span></button></th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    </section>

    <aside class="compare-tray" id="compare-tray" hidden aria-label="Model comparison basket">
      <div class="compare-tray-chips" id="compare-tray-chips"></div>
      <div class="util-actions">
        <button class="btn btn-secondary btn-xs" type="button" id="tray-clear-btn">Clear</button>
        <button class="btn btn-secondary btn-xs" type="button" id="tray-md-btn">Copy Markdown</button>
        <a class="btn btn-primary btn-xs" id="tray-compare-link" href="${escapeHtml(urlFor('/compare/'))}">Compare</a>
      </div>
    </aside>

    <section class="section">
      <div class="section-head">
        <div>
          <h2>Workload calculators</h2>
          <p class="section-desc">Estimate real budgets for chat products, coding agents, GPU hosting, and self-hosted automation.</p>
        </div>
        <a href="${escapeHtml(urlFor('/calculators/'))}" style="font-size:0.9375rem;font-weight:600;">All calculators</a>
      </div>
      <div class="index-ledger">
        ${CALCULATOR_META.map(
          (c) => `<a class="index-row" href="${escapeHtml(urlFor(`/calculators/${c.slug}/`))}">
          <div class="index-row-head">
            <span class="index-row-title">${escapeHtml(c.title)}</span>
            <span class="index-row-meta">${escapeHtml(c.tag)}</span>
          </div>
          <p class="index-row-desc">${escapeHtml(c.desc)}</p>
        </a>`
        ).join('\n')}
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <h2>Side-by-side comparisons</h2>
          <p class="section-desc">Blended price per 1M tokens (3:1 input-to-output ratio) on common pairings.</p>
        </div>
        <a href="${escapeHtml(urlFor('/compare/'))}" style="font-size:0.9375rem;font-weight:600;">Compare any two models</a>
      </div>
      <div class="link-chip-grid">
        ${topPairs
          .slice(0, 12)
          .map(
            (p) => `<a class="link-chip" href="${escapeHtml(urlFor(`/compare/${p.slug}/`))}">
            <span>${escapeHtml(shortModelName(p.a.name))} vs ${escapeHtml(shortModelName(p.b.name))}</span>
            <span class="sub">${escapeHtml(formatPer1M(p.a.blendedPer1M))} / ${escapeHtml(formatPer1M(p.b.blendedPer1M))}</span>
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
    pageData: { heroModels: heroSlim, paretoModels: paretoSlim },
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

  // 4 opinionated, live-computed defaults for real production stacks
  const pickJson = [...priorityModels]
    .filter((m) => m.modalities?.hasTools && m.modalities?.hasStructuredOutputs && ((m.benchmarks?.intelligenceIndex ?? 0) >= 35 || (m.valueScore ?? 0) >= 40))
    .sort((a, b) => a.blendedPer1M - b.blendedPer1M)[0] || priorityModels[0];

  const pickRag = [...priorityModels]
    .filter((m) => m.blendedPer1M <= 2.5 && m.cacheReadPer1M !== null)
    .sort((a, b) => (b.benchmarks?.intelligenceIndex ?? 0) - (a.benchmarks?.intelligenceIndex ?? 0) || a.blendedPer1M - b.blendedPer1M)[0] || priorityModels[0];

  const pickCode = [...priorityModels]
    .filter((m) => m.benchmarks?.codingIndex !== null && m.cacheReadPer1M !== null)
    .sort((a, b) => (b.benchmarks?.codingIndex ?? 0) - (a.benchmarks?.codingIndex ?? 0) || a.blendedPer1M - b.blendedPer1M)[0] || priorityModels[0];

  const pickSelfHost = [...priorityModels]
    .filter((m) => m.isOpenWeight && m.vramQ4GB !== null && m.vramQ4GB <= 76)
    .sort((a, b) => (b.benchmarks?.intelligenceIndex ?? b.benchmarks?.codingIndex ?? 0) - (a.benchmarks?.intelligenceIndex ?? a.benchmarks?.codingIndex ?? 0))[0] || priorityModels.find((m) => m.isOpenWeight) || priorityModels[0];

  const defaults = [
    {
      role: 'High-volume JSON & classification',
      m: pickJson,
      note: `Supports tool calls and strict JSON schemas at ${formatPer1M(pickJson.blendedPer1M)}/1M blended. Use for routing, extraction, and triage instead of a frontier model.`,
      caveat: pickJson.cacheReadPer1M === null ? 'Caveat: no separate cache-read rate listed.' : `Cache reads drop input to ${formatPer1M(pickJson.cacheReadPer1M)}/1M.`,
    },
    {
      role: 'General chat & RAG',
      m: pickRag,
      note: `Strongest published intelligence under $2.50/1M blended with cached reads at ${formatPer1M(pickRag.cacheReadPer1M)}/1M. Keep system docs at the top of the prompt.`,
      caveat: `Output is ${(pickRag.outputPer1M / Math.max(pickRag.inputPer1M, 0.001)).toFixed(1)}× input price — cap max_tokens for support chats.`,
    },
    {
      role: 'Repo-scale coding & agents',
      m: pickCode,
      note: `Top Coding Agent Index (${pickCode.benchmarks?.codingIndex ?? '—'}) with prompt caching. Best reserved for multi-file edits and hard debugging steps.`,
      caveat: 'Avoid sending every tool retry or grep summary back to this tier without prefix caching.',
    },
    {
      role: 'Single-node self-hosted (≤ 80 GB)',
      m: pickSelfHost,
      note: `Open-weight model estimated at ~${pickSelfHost.vramQ4GB || '?'} GB VRAM in Q4_K_M (${pickSelfHost.recommendedGpuName || 'single GPU'}).`,
      caveat: 'Only beats API spend once traffic stays steady around the clock. Check GPU break-even first.',
    },
  ];

  const providerOptions = [...new Set(priorityModels.map((m) => m.provider))]
    .sort((a, b) => a.localeCompare(b))
    .map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`)
    .join('\n');

  const dirRows = priorityModels
    .map((m) => {
      const sName = shortModelName(m.name);
      const hasCache = m.cacheReadPer1M !== null;
      const hasBatch = m.batchInputPer1M !== null;
      const hasTools = Boolean(m.modalities?.hasTools);
      const hasJson = Boolean(m.modalities?.hasStructuredOutputs);
      const hasVision = Boolean(m.modalities?.hasVision);
      const caps = [
        hasTools ? 'Tools' : null,
        hasJson ? 'JSON' : null,
        hasBatch ? 'Batch' : null,
        hasVision ? 'Vision' : null,
        m.isOpenWeight ? 'Open' : null,
      ].filter(Boolean).join(' · ') || 'Text';
      const searchStr = `${m.name} ${m.provider} ${m.id}`.toLowerCase();
      return `<tr data-search="${escapeHtml(searchStr)}" data-provider="${escapeHtml(m.provider)}" data-open="${m.isOpenWeight ? '1' : '0'}" data-tools="${hasTools ? '1' : '0'}" data-json="${hasJson ? '1' : '0'}" data-cache="${hasCache ? '1' : '0'}" data-batch="${hasBatch ? '1' : '0'}" data-vision="${hasVision ? '1' : '0'}" data-blended="${m.blendedPer1M}">
        <th scope="row" class="sticky-col">
          <a class="model-cell-title" href="${escapeHtml(urlFor(`/models/${m.slug}/`))}">${escapeHtml(sName)}</a>
          <span class="model-cell-sub mono" style="font-size:0.75rem;">${escapeHtml(m.id)}</span>
        </th>
        <td>${escapeHtml(m.provider)}</td>
        <td class="right num">${escapeHtml(formatPer1M(m.inputPer1M))}</td>
        <td class="right num">${escapeHtml(formatPer1M(m.outputPer1M))}</td>
        <td class="right num">${escapeHtml(formatPer1M(m.cacheReadPer1M))}</td>
        <td class="right num">${escapeHtml(formatContext(m.contextLength))}</td>
        <td><span style="font-size:0.8125rem;color:var(--text-muted);">${escapeHtml(caps)}</span></td>
        <td class="right"><a href="${escapeHtml(urlFor(`/compare/?models=${m.slug}`))}" style="font-size:0.8125rem;font-weight:600;">Compare</a></td>
      </tr>`;
    })
    .join('\n');

  const bodyHtml = `<div class="container">
    ${renderBreadcrumbs([{ label: 'Home', href: '/' }, { label: 'Models' }], urlFor)}
    <h1>Model directory and production defaults</h1>
    <p class="hero-sub">${priorityModels.length} active endpoints with input, output, and cached-read rates. Start with the four workload picks below, or filter the full table by license, tool support, and price ceiling.</p>

    <section class="section" style="margin-block-start:24px;">
      <h2>Four defaults that cover most production stacks</h2>
      <div class="shortlist-grid">
        ${defaults.map((d) => `<article class="shortlist-card">
          <div><span class="shortlist-role">${escapeHtml(d.role)}</span></div>
          <div class="shortlist-main">
            <a class="shortlist-title" href="${escapeHtml(urlFor(`/models/${d.m.slug}/`))}">${escapeHtml(shortModelName(d.m.name))}</a>
            <span class="shortlist-id">${escapeHtml(d.m.id)}</span>
            <p class="shortlist-note">${escapeHtml(d.note)}</p>
            <p class="shortlist-note" style="color:var(--text-dim);font-size:0.8125rem;">${escapeHtml(d.caveat)}</p>
          </div>
          <div class="shortlist-rate">In ${escapeHtml(formatPer1M(d.m.inputPer1M))}<br />Out ${escapeHtml(formatPer1M(d.m.outputPer1M))}<br />Cache ${escapeHtml(formatPer1M(d.m.cacheReadPer1M))}</div>
        </article>`).join('\n')}
      </div>
    </section>

    <section class="section" id="directory">
      <div class="section-head">
        <div>
          <h2 id="md-heading">Filter all ${priorityModels.length} tracked endpoints</h2>
          <p class="section-desc">Rates are USD per 1M tokens from public OpenRouter endpoints. Press Ctrl+K from any page to jump straight to a model.</p>
        </div>
        <span id="md-count" class="text-dim" style="font-size:0.875rem;">Showing ${priorityModels.length} of ${priorityModels.length}</span>
      </div>
      <div class="toolbar-controls" style="margin-block-end:14px;">
        <div class="toolbar-selects">
          <select class="toolbar-select" id="md-provider" aria-label="Filter by provider">
            <option value="all">All providers</option>
            ${providerOptions}
          </select>
          <select class="toolbar-select" id="md-license" aria-label="Filter by license">
            <option value="all">All licenses</option>
            <option value="open">Open weights</option>
            <option value="proprietary">Closed API</option>
          </select>
          <select class="toolbar-select" id="md-cap" aria-label="Filter by capability">
            <option value="all">Any capability</option>
            <option value="tools">Tool calling</option>
            <option value="json">Structured JSON</option>
            <option value="cache">Prompt cache</option>
            <option value="batch">Batch pricing</option>
            <option value="vision">Vision</option>
          </select>
          <select class="toolbar-select" id="md-price" aria-label="Filter by price ceiling">
            <option value="all">Any price</option>
            <option value="0.5">Under $0.50/1M</option>
            <option value="2">Under $2/1M</option>
            <option value="5">Under $5/1M</option>
          </select>
        </div>
        <input class="search-box" type="search" id="md-search" placeholder="Filter name, provider, or id" aria-label="Filter directory" />
      </div>
      <div class="table-wrap table-wrap-sticky" tabindex="0" role="region" aria-labelledby="md-heading">
        <table id="models-dir-table">
          <thead>
            <tr>
              <th scope="col" class="sticky-col">Model &amp; API ID</th>
              <th scope="col">Provider</th>
              <th scope="col" class="right">In / 1M</th>
              <th scope="col" class="right">Out / 1M</th>
              <th scope="col" class="right">Cache read</th>
              <th scope="col" class="right">Context</th>
              <th scope="col">Capabilities</th>
              <th scope="col" class="right">Action</th>
            </tr>
          </thead>
          <tbody>
            ${dirRows}
          </tbody>
        </table>
      </div>
    </section>

    <div class="section">${renderProKitBanner(ctx)}</div>
  </div>`;

  return renderLayout({
    title: 'Model directory & production defaults',
    description: `Filter ${priorityModels.length} LLM API endpoints by token price, prompt caching, tool calling, license, and context window.`,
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

  const benchItems = [
    { label: 'Intelligence Index', value: m.benchmarks.intelligenceIndex, max: 100 },
    { label: 'Coding Agent Index', value: m.benchmarks.codingIndex, max: 100 },
    { label: 'Engineering Index', value: m.benchmarks.engineeringIndex, max: 100 },
    { label: 'Finance & Accounting', value: m.benchmarks.financeIndex, max: 100 },
    { label: 'Legal Reasoning', value: m.benchmarks.legalIndex, max: 100 },
    { label: 'Cybersecurity Index', value: m.benchmarks.cyberIndex, max: 100 },
    { label: 'Multilingual Index', value: m.benchmarks.multilingualIndex, max: 100 },
    { label: 'Design Arena Elo', value: m.benchmarks.topArenaElo, max: 1700 },
  ].filter((b) => b.value !== null && b.value !== undefined);

  const capBadges = [
    m.modalities?.hasTools ? 'Tool calling' : null,
    m.modalities?.hasStructuredOutputs ? 'Structured JSON' : null,
    m.modalities?.hasReasoning ? 'Reasoning' : null,
    m.modalities?.hasVision ? 'Vision' : null,
    m.cacheReadPer1M !== null ? 'Prompt cache' : null,
    m.batchInputPer1M !== null ? 'Batch 50%' : null,
  ].filter(Boolean);

  const bodyHtml = `<div class="container">
    ${renderBreadcrumbs([
      { label: 'Home', href: '/' },
      { label: 'Models', href: '/models/' },
      { label: sName },
    ], ctx.urlFor)}

    <p class="meta-line">${escapeHtml(m.provider)} · ${m.isOpenWeight ? 'Open-weight' : 'Proprietary API'}${m.benchmarks.intelligenceIndex ? ` · Intelligence ${m.benchmarks.intelligenceIndex}` : ''}${m.benchmarks.codingIndex ? ` · Coding ${m.benchmarks.codingIndex}` : ''}</p>

    <h1>${escapeHtml(sName)} API Pricing${m.isOpenWeight ? ' and VRAM' : ''}</h1>
    <div class="model-id-bar">
      <code>${escapeHtml(m.id)}</code>
      <button class="btn btn-secondary btn-xs" type="button" data-copy-text="${escapeHtml(m.id)}">Copy ID</button>
      ${capBadges.map((tag) => `<span class="badge">${escapeHtml(tag)}</span>`).join('')}
    </div>
    <p class="hero-sub">${escapeHtml(m.description || `Live token pricing, caching discounts, context window specs, and interactive monthly cost calculator for ${sName} (${m.id}).`)}</p>

    <div class="stats-grid">
      <div class="stat-card"><div class="stat-label">Input / 1M Tokens</div><div class="stat-value">${escapeHtml(formatPer1M(m.inputPer1M))}</div><div class="stat-sub">Blended 3:1: ${escapeHtml(formatPer1M(m.blendedPer1M))}</div></div>
      <div class="stat-card"><div class="stat-label">Output / 1M Tokens</div><div class="stat-value">${escapeHtml(formatPer1M(m.outputPer1M))}</div><div class="stat-sub">${m.batchOutputPer1M ? `Batch: ${formatPer1M(m.batchOutputPer1M)}/1M` : 'Standard tier'}</div></div>
      <div class="stat-card"><div class="stat-label">Cache Read / 1M</div><div class="stat-value">${escapeHtml(formatPer1M(m.cacheReadPer1M))}</div><div class="stat-sub">${m.cacheReadPer1M !== null ? `${Math.round((1 - m.cacheReadPer1M / Math.max(m.inputPer1M, 0.0001)) * 100)}% off input` : 'Not separately priced'}</div></div>
      <div class="stat-card"><div class="stat-label">Context Window</div><div class="stat-value">${escapeHtml(formatContext(m.contextLength))}</div><div class="stat-sub">${m.maxCompletionTokens ? `Max out: ${formatContext(m.maxCompletionTokens)}` : 'Live spec'}</div></div>
    </div>

    ${benchItems.length ? `
    <section class="section">
      <h2>Benchmark scores</h2>
      <div class="bench-list">
        ${benchItems
          .map((b) => {
            const pct = Math.max(4, Math.min(100, Math.round((Number(b.value) / b.max) * 100)));
            return `<div class="bench-row">
              <div class="bench-row-top">
                <span class="bench-row-label">${escapeHtml(b.label)}</span>
                <span class="bench-row-val">${escapeHtml(b.value)}</span>
              </div>
              <div class="bench-track"><div class="bench-fill" style="width:${pct}%"></div></div>
            </div>`;
          })
          .join('\n')}
      </div>
    </section>` : ''}

    <section class="section">
      <h2>Monthly cost estimate</h2>
      <div class="calc-shell" id="model-tco-calc" data-gpu-monthly="${gpuTier ? gpuTier.monthly24x7Usd : 0}" data-gpu-name="${escapeHtml(gpuTier ? gpuTier.name : '')}">
        <div class="calc-controls">
          <div class="control-group"><div class="control-label"><span>Tasks / day</span><span class="control-value" id="mc-rpd-val">5,000/day</span></div><input id="mc-rpd" type="range" min="100" max="200000" step="100" value="5000" /></div>
          <div class="control-group"><div class="control-label"><span>Turns / task</span><span class="control-value" id="mc-turns-val">1 turn</span></div><input id="mc-turns" type="range" min="1" max="20" step="1" value="1" /></div>
          <div class="control-group"><div class="control-label"><span>Base input tokens</span><span class="control-value" id="mc-in-val">1,500 tok</span></div><input id="mc-in" type="range" min="100" max="32000" step="100" value="1500" /></div>
          <div class="control-group"><div class="control-label"><span>Output tokens / turn</span><span class="control-value" id="mc-out-val">500 tok</span></div><input id="mc-out" type="range" min="50" max="8000" step="50" value="500" /></div>
          <div class="control-group"><div class="control-label"><span>Cache hit rate</span><span class="control-value" id="mc-cache-val">25%</span></div><input id="mc-cache" type="range" min="0" max="95" step="5" value="25" /></div>
          ${m.batchInputPer1M ? `<label class="toggle-row" for="mc-batch"><span>Use Batch pricing (${escapeHtml(formatPer1M(m.batchInputPer1M))}/1M)</span><input id="mc-batch" type="checkbox" /></label>` : ''}
        </div>
        <div class="card">
          <div class="calc-head-bar">
            <span class="text-strong" style="font-size:0.95rem;">Projected bill</span>
            <div class="util-actions">
              <button class="btn btn-secondary btn-xs" type="button" id="mc-share-btn">Copy link</button>
              <button class="btn btn-primary btn-xs" type="button" id="mc-export-gate">Routing setup &amp; summary</button>
            </div>
          </div>
          <div class="result-grid">
            <div class="result-box highlight"><div class="result-k">Estimated monthly bill</div><div class="result-v" id="mc-monthly">—</div></div>
            <div class="result-box"><div class="result-k">Annualized run-rate</div><div class="result-v" id="mc-annual">—</div></div>
            <div class="result-box"><div class="result-k">Cost / task</div><div class="result-v" id="mc-per-req">—</div></div>
          </div>
          ${gpuTier ? `<p id="mc-breakeven" style="font-size:0.9rem;color:var(--text-muted);background:var(--bg-elevated);padding:10px 12px;border-radius:8px;border:1px solid var(--border);margin:0 0 14px;"></p>` : ''}
          <h3 style="font-size:0.95rem;margin:0 0 10px;">Closest alternatives (same workload)</h3>
          <div class="bar-list" id="mc-alt-bars"></div>
          <div class="guidance-callout" id="mc-guidance"></div>
        </div>
      </div>
    </section>

    <section class="section prose">
      <h2>Billing notes &amp; caveats</h2>
      <ul>
        <li><strong>Reference bill (10M input + 2M output):</strong> <code>$${(m.inputPer1M * 10 + m.outputPer1M * 2).toFixed(2)}/mo</code> before caching or batch discounts.</li>
        <li><strong>Output multiplier:</strong> Output tokens cost <strong>${(m.outputPer1M / Math.max(m.inputPer1M, 0.0001)).toFixed(1)}×</strong> input tokens.${m.outputPer1M / Math.max(m.inputPer1M, 0.0001) >= 4 ? ' Cap <code>max_tokens</code> and trim verbose system prompts so long replies do not dominate the invoice.' : ''}</li>
        <li><strong>Prompt caching:</strong> ${m.cacheReadPer1M !== null ? `Cached prefix reads bill at ${formatPer1M(m.cacheReadPer1M)}/1M (${Math.round((1 - m.cacheReadPer1M / Math.max(m.inputPer1M, 0.0001)) * 100)}% off input). Place static instructions and tool schemas first so the leading block stays above 1,024 tokens.` : 'No separate cache-read rate is listed on this endpoint. Multi-turn agent loops pay full input rates on every step.'}</li>
        <li><strong>Self-hosting:</strong> ${m.isOpenWeight && gpuTier ? `Open weights (~${m.vramQ4GB} GB Q4_K_M VRAM on ${gpuTier.name}, ~$${gpuTier.monthly24x7Usd}/mo 24/7). Renting a dedicated GPU only wins once monthly API spend consistently clears $${gpuTier.monthly24x7Usd}/mo.` : 'Closed-weight API model. You cannot self-host it; compare open-weight models in the directory if data residency or flat GPU spend matters.'}</li>
      </ul>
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
      <h2>Comparisons with ${escapeHtml(sName)}</h2>
      <div class="link-chip-grid">
        ${relatedPairs
          .map(
            (p) => `<a class="link-chip" href="${escapeHtml(ctx.urlFor(`/compare/${p.slug}/`))}">
            <span>${escapeHtml(shortModelName(p.a.name))} vs ${escapeHtml(shortModelName(p.b.name))}</span>
            <span class="sub">${escapeHtml(formatPer1M(p.a.blendedPer1M))} / ${escapeHtml(formatPer1M(p.b.blendedPer1M))}</span>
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
        (b.benchmarks.codingIndex ?? b.benchmarks.engineeringIndex ?? -1) -
          (a.benchmarks.codingIndex ?? a.benchmarks.engineeringIndex ?? -1) ||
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
    <p class="meta-line">Local kit v2.0 · Node.js &gt;= 20 or Python &gt;= 3.10 · Zero external dependencies</p>
    <h1>TokenMeter Router &amp; Auditor Documentation</h1>
    <p class="hero-sub">Exact reference for the 17-file archive: Node.js CLI flags, <code>localhost:8787</code> OpenAI-compatible proxy endpoints, env vars, Python stdlib SDK, and CSV/JSONL log auditor.</p>

    <h2>1. Quick start</h2>
    <div class="code-block"><div class="code-head"><span>Terminal</span></div>
      <pre>unzip llm-finops-pro-kit-v1.zip -d tokenmeter-pro
cd tokenmeter-pro
node tests/run-kit-tests.mjs       # Offline test suite (no npm install)
node cli/tokenmeter.mjs doctor     # Checks runtime, sync feed &amp; API key
node cli/tokenmeter.mjs sync       # Pulls today's routing table &amp; prices
node cli/tokenmeter.mjs route "Classify ticket: billing refund"</pre>
    </div>

    <h2>2. Node.js CLI commands &amp; flags</h2>
    <div class="table-wrap" style="margin-block:12px;">
      <table>
        <thead><tr><th>Command</th><th>Behavior</th></tr></thead>
        <tbody>
          <tr><td><code>node cli/tokenmeter.mjs doctor</code></td><td>Checks Node version (&gt;=20), active tiers source, <code>OPENROUTER_API_KEY</code>, and <code>/api/kit-manifest.json</code> reachability.</td></tr>
          <tr><td><code>node cli/tokenmeter.mjs sync</code></td><td>Downloads <code>/api/router-tiers.json</code> to <code>~/.tokenmeter/router-tiers.json</code> and checks kit version.</td></tr>
          <tr><td><code>node cli/tokenmeter.mjs route "&lt;prompt&gt;"</code></td><td>Classifies the prompt into one of 6 tiers and prints primary, fallbacks, and % savings vs frontier.</td></tr>
          <tr><td><code>node cli/tokenmeter.mjs audit &lt;file&gt; [--html out.html] [--days 30]</code></td><td>Audits CSV, JSON, or JSONL usage logs and optionally writes a standalone light-paper HTML report.</td></tr>
          <tr><td><code>node cli/tokenmeter.mjs proxy [--port 8787] [--host 127.0.0.1] [--allow-lan]</code></td><td>Starts the OpenAI-compatible HTTP proxy. Refuses non-loopback binds unless <code>TOKENMETER_PROXY_TOKEN</code> or <code>--allow-lan</code> is set.</td></tr>
        </tbody>
      </table>
    </div>

    <h2>3. Local proxy endpoints, virtual models &amp; headers</h2>
    <p>Point your OpenAI SDK, LangChain, Vercel AI SDK, Cursor, or Cline <code>baseURL</code> at <code>http://127.0.0.1:8787/v1</code>:</p>
    <div class="code-block"><div class="code-head"><span>Start proxy with budget caps</span></div>
      <pre>export OPENROUTER_API_KEY="your-key"
export TOKENMETER_DAILY_BUDGET_USD="25"
export TOKENMETER_MONTHLY_BUDGET_USD="300"
node cli/tokenmeter.mjs proxy --port 8787
# Live telemetry view: http://127.0.0.1:8787/dashboard</pre>
    </div>
    <ul>
      <li><strong>OpenAI &amp; Anthropic routes:</strong> <code>POST /v1/chat/completions</code> (SSE <code>stream: true</code>, <code>tools</code>, <code>tool_choice</code>, <code>response_format</code>, <code>stop</code>, <code>top_p</code>, <code>reasoning</code>, auto <code>cache_control</code> injection <code>&gt;=1,024</code> tok), <code>POST /v1/messages</code> &amp; <code>POST /v1/messages/count_tokens</code> (native Claude Code <code>ANTHROPIC_BASE_URL</code> bridge, JSON &amp; SSE), <code>GET /v1/models</code>, <code>GET /health</code>, <code>GET /stats</code>, <code>GET /dashboard</code>.</li>
      <li><strong>Pre-flight guardrails &amp; alerts:</strong> Outbound DLP secret &amp; PII firewall (<code>redact</code> | <code>block</code> | <code>off</code>, Luhn-checked cards, <code>ollama/*</code> exempt), agent infinite-loop circuit breaker (<code>HTTP 429</code>), sliding context trimmer (<code>maxContextMessages</code>), global kill-switch (<code>HTTP 503</code>), project attribution (<code>x-tokenmeter-project</code>), and Slack/Discord/HTTPS budget webhooks.</li>
      <li><strong>6-workspace Super Admin console &amp; API:</strong> <code>POST /admin/login</code>, <code>POST /admin/logout</code>, <code>GET /admin/state</code>, <code>POST /admin/config</code>, <code>POST /admin/providers</code> (7 gateways incl. <code>$0</code> local Ollama), <code>POST /admin/tiers</code>, <code>POST /admin/rules</code>, <code>POST /admin/keys</code> (<code>tm_vk_...</code> keys across Bearer &amp; <code>x-api-key</code>), <code>POST /admin/simulate</code>, <code>GET /admin/ollama-probe</code>, <code>POST /admin/dlp-test</code>, <code>POST /admin/webhook-test</code>, <code>POST /admin/optimize-prompt</code>, <code>POST /admin/actions</code> (<code>reset-budget</code>, <code>clear-cache</code>, <code>reset-loops</code>, <code>clear-sim</code>, <code>clear-logs</code>, <code>sync-tiers</code>), <code>POST /admin/test-route</code>, <code>POST /admin/audit-log</code> (loopback + <code>tm_admin_sid</code> cookie with <code>x-csrf-token</code> on <code>POST</code>, or <code>x-tokenmeter-admin-key</code> header).</li>
      <li><strong>Virtual model IDs:</strong> <code>auto</code>, <code>tokenmeter/auto</code>, <code>tokenmeter/cheap</code>, <code>tokenmeter/balanced</code>, <code>tokenmeter/frontier</code>, <code>tokenmeter/coding</code>, <code>tokenmeter/vision</code>, <code>tokenmeter/long_context</code>, plus <code>ollama/&lt;tag&gt;</code> for <code>$0</code> local models.</li>
      <li><strong>Response headers:</strong> <code>x-tokenmeter-tier</code>, <code>x-tokenmeter-model</code>, <code>x-tokenmeter-cost-usd</code>, <code>x-tokenmeter-cache</code> (<code>HIT</code> or <code>MISS</code>), <code>x-tokenmeter-dlp-redactions</code>.</li>
      <li><strong>Docker Compose:</strong> Set provider keys as needed, then run <code>docker compose up -d</code> (binds host <code>127.0.0.1:8787</code> by default with persistent volume <code>tokenmeter_data</code>).</li>
    </ul>

    <h2>4. Environment variables &amp; local state files</h2>
    <div class="table-wrap" style="margin-block:12px;">
      <table>
        <thead><tr><th>Variable</th><th>Default &amp; purpose</th></tr></thead>
        <tbody>
          <tr><td><code>OPENROUTER_API_KEY</code></td><td>Upstream API key (or passed per-request as <code>Authorization: Bearer</code> when <code>TOKENMETER_PROXY_TOKEN</code> is unset).</td></tr>
          <tr><td><code>TOKENMETER_PROXY_TOKEN</code></td><td>Bearer / <code>x-tokenmeter-token</code> auth guard for <code>/v1/*</code> and <code>/stats</code> routes (exempts <code>/health</code>, <code>/dashboard</code>, <code>/admin/*</code>). Required for non-loopback binds.</td></tr>
          <tr><td><code>TOKENMETER_ADMIN_KEY</code></td><td>Optional fixed Super Admin key; otherwise auto-generated once into <code>~/.tokenmeter/admin-key.txt</code> (SHA-256 hashed in <code>admin-config.json</code>).</td></tr>
          <tr><td><code>TOKENMETER_ADMIN_USER</code></td><td>Default <code>superadmin</code> username enrolled on startup (defaults to the OS username).</td></tr>
          <tr><td><code>TOKENMETER_DAILY_BUDGET_USD</code></td><td><code>25</code> — hard daily USD limit checked before every call.</td></tr>
          <tr><td><code>TOKENMETER_MONTHLY_BUDGET_USD</code></td><td><code>300</code> — hard monthly USD limit checked before every call.</td></tr>
          <tr><td><code>TOKENMETER_PORT</code> / <code>TOKENMETER_HOST</code></td><td><code>8787</code> / <code>127.0.0.1</code> — proxy listen address.</td></tr>
          <tr><td><code>TOKENMETER_UPSTREAM_URL</code></td><td><code>https://openrouter.ai/api/v1</code> — HTTPS OpenAI-compatible upstream endpoint (or loopback HTTP for local Ollama/vLLM).</td></tr>
          <tr><td><code>TOKENMETER_HOME</code></td><td><code>~/.tokenmeter</code> — directory storing <code>router-tiers.json</code>, <code>admin-config.json</code>, <code>admin-key.txt</code>, <code>budget-ledger.json</code>, <code>response-cache.json</code>, <code>response-cache-py.json</code>, and <code>usage-log.jsonl</code>.</td></tr>
        </tbody>
      </table>
    </div>

    <h2>5. Node.js &amp; Python SDK usage</h2>
    <div class="code-block"><div class="code-head"><span>Python 3.10+ stdlib CLI (zero pip install)</span></div>
      <pre>python3 router/smart_llm_router.py --doctor
python3 router/smart_llm_router.py --sync
python3 router/smart_llm_router.py --classify "Extract JSON invoice fields"</pre>
    </div>
    <p>Programmatic entrypoints: Node exports <code>SmartLlmRouter</code> (<code>complete()</code>, <code>completeStream()</code>), <code>loadTiers()</code>, <code>syncLiveTiers()</code>, <code>classifyWorkload()</code>, <code>buildCacheFriendlyMessages()</code>, and <code>computeCostUsd()</code> with TypeScript types in <code>router/smart-llm-router.d.ts</code>. Python exports <code>SmartLLMRouter</code> (<code>complete()</code>, <code>stream()</code>), <code>load_tiers()</code>, <code>sync_live_tiers()</code>, and <code>classify_workload()</code>.</p>

    <h2>6. CSV / JSONL log auditor &amp; accepted columns</h2>
    <div class="code-block"><div class="code-head"><span>Generate standalone light-paper HTML report</span></div>
      <pre>node cli/tokenmeter.mjs audit auditor/sample-openrouter.csv --html report.html --days 30
node cli/tokenmeter.mjs audit auditor/sample-usage.jsonl --html report.html</pre>
    </div>
    <p>Accepts CSV (header aliases: <code>model</code>/<code>model_name</code>/<code>model_id</code>, <code>tokens_prompt</code>/<code>prompt_tokens</code>/<code>input_tokens</code>, <code>tokens_completion</code>/<code>completion_tokens</code>/<code>output_tokens</code>, <code>cached_tokens</code>/<code>cache_read_tokens</code>, <code>cost_total</code>/<code>costUsd</code>/<code>cost</code>, <code>app_name</code>/<code>task</code>/<code>task_type</code>, <code>async_eligible</code>), JSON arrays, and JSONL logs. Models 4 savings levers: tier routing, prefix prompt caching (<code>&gt;=2,000</code> input tokens with 0 cache hits), async batch pricing (50%), and SHA-256 duplicate exact prompts.</p>

    <h2>7. Daily routing feed &amp; troubleshooting</h2>
    <ul>
      <li><strong>Cloud feed (02:15 UTC daily):</strong> <a href="${escapeHtml(ctx.urlFor('/api/router-tiers.json'))}"><code>/api/router-tiers.json</code></a> and <a href="${escapeHtml(ctx.urlFor('/api/kit-manifest.json'))}"><code>/api/kit-manifest.json</code></a> (24h local cache TTL, automatic fallback to <code>router/bundled-tiers.json</code> when offline).</li>
      <li><strong><code>Daily/Monthly budget exceeded</code>:</strong> Check or reset <code>~/.tokenmeter/budget-ledger.json</code>, or raise <code>TOKENMETER_DAILY_BUDGET_USD</code> / <code>TOKENMETER_MONTHLY_BUDGET_USD</code>.</li>
      <li><strong><code>Refusing to bind non-loopback address</code>:</strong> Keep default <code>127.0.0.1</code> for local apps, or set <code>TOKENMETER_PROXY_TOKEN</code> before passing <code>--host 0.0.0.0</code>.</li>
      <li><strong>Lost download or receipt:</strong> Invoices, VAT receipts, and ZIP re-downloads are served directly by Gumroad using your purchase email.</li>
    </ul>
    <p>Security policy and private bug reporting: <a href="${escapeHtml(ctx.urlFor('/security/'))}">Security &amp; payments</a>.</p>
  </div>`;

  return renderLayout({
    title: 'Documentation — Local router & log auditor',
    description: 'Exact CLI flags, localhost:8787 proxy routes, virtual models, env vars, Python stdlib SDK, and CSV/JSONL auditor reference for TokenMeter v2.0.',
    canonicalPath: '/docs/',
    activeNav: 'docs',
    bodyHtml,
    ctx,
  });
}

function renderProKitPage(ctx) {
  const pk = ctx.monetization.proKit || {};
  const hasCheckout = Boolean(pk.checkoutUrl && pk.checkoutUrl.trim());
  const priceDisplay = pk.priceDisplay || '$19';
  const numericPrice = priceDisplay.replace(/[^0-9.]/g, '') || '19.00';

  const priceMap = {};
  for (const m of ctx.models) {
    priceMap[m.id] = { in: m.inputPer1M, out: m.outputPer1M, cache: m.cacheReadPer1M };
  }
  const cheapModel = [...ctx.models]
    .filter((m) => m.blendedPer1M <= 0.3 && m.modalities?.hasTools)
    .sort((a, b) => (b.valueScore ?? 0) - (a.valueScore ?? 0) || a.blendedPer1M - b.blendedPer1M)[0] || ctx.models[0];
  const frontierModel = ctx.models[0];

  const bodyHtml = `<div class="container prose">
    ${renderBreadcrumbs([{ label: 'Home', href: '/' }, { label: 'Local router & auditor' }], ctx.urlFor)}
    <p class="meta-line">${hasCheckout ? 'v2.0 · MIT license · Zero npm or pip dependencies' : 'Open CSV and JSON pricing feed'}</p>
    <h1>${escapeHtml(pk.title || 'TokenMeter Local Router & Log Auditor')}</h1>
    <p class="hero-sub">Stop sending simple classification, extraction, and summary turns to frontier rates. Run a local proxy on <code>localhost:8787</code>, enforce a hard daily USD cap, and audit real CSV/JSONL exports before touching production code.</p>

    <div class="offer-sheet" style="margin-block:24px;">
      <div>
        <div class="text-strong" style="font-size:1.75rem;letter-spacing:-0.02em;font-variant-numeric:tabular-nums;">${hasCheckout ? escapeHtml(priceDisplay) : 'Free dataset'}</div>
        <p style="margin-block-start:4px;">${hasCheckout ? 'One-time purchase · 17 local files · Daily routing JSON feed included.' : 'Download the daily-synced CSV and JSON pricing matrix.'}</p>
      </div>
      <div class="offer-actions">
        <div class="offer-btns">
          ${
            hasCheckout
              ? `<a class="btn btn-primary" href="${escapeHtml(pk.checkoutUrl)}" target="_blank" rel="noopener noreferrer" data-verified-external="1">Get local kit (${escapeHtml(priceDisplay)})</a>
                 <a class="btn btn-secondary" href="${escapeHtml(ctx.urlFor('/docs/'))}">Read docs</a>`
              : `<a class="btn btn-primary" href="${escapeHtml(ctx.urlFor('/api/models.csv'))}">Download CSV</a>
                 <a class="btn btn-secondary" href="${escapeHtml(ctx.urlFor('/api/models.json'))}">View JSON API</a>`
          }
        </div>
        <p class="offer-terms">${hasCheckout ? 'Receipts and re-downloads handled automatically by Gumroad.' : 'No account required.'}</p>
      </div>
    </div>

    <section class="auditor-workbench" id="log-auditor" style="max-inline-size:none;">
      <h2 style="margin-block-start:0;">Test a usage log locally (20-row browser preview)</h2>
      <p style="margin-block:4px 10px;max-inline-size:66ch;">Drop an OpenRouter CSV or OpenAI/LiteLLM JSONL export below — or load our 45-call sample log. Parsing runs strictly in your browser; nothing is uploaded.</p>
      <div class="auditor-controls">
        <label class="auditor-file-label">Upload CSV / JSONL<input type="file" id="la-file" accept=".csv,.jsonl,.txt" /></label>
        <button class="btn btn-secondary btn-sm" type="button" id="la-load-sample">Load 45-call sample log</button>
        <button class="btn btn-secondary btn-sm" type="button" id="la-run-btn">Analyze log</button>
        <span class="text-dim" style="font-size:0.8125rem;" id="la-status">Free browser limit: first 20 rows.</span>
      </div>
      <textarea class="prompt-box" id="la-input" style="min-block-size:112px;" placeholder="model,tokens_prompt,tokens_completion,cached_tokens,cost_total,app_name,async_eligible&#10;anthropic/claude-opus-5.6,4500,620,0,0.0304,classify_support,false"></textarea>
      <div id="la-results" style="margin-block-start:14px;"></div>
    </section>

    <h2>When you should not buy this</h2>
    <p>If your app spends under <strong>$40/month</strong> on LLM APIs, stay on a single model and one SDK call. Routing adds a moving part that is not worth maintaining until wasted frontier calls or runaway loops actually show up on your invoice.</p>

    <h2>Exact 17-file archive manifest</h2>
    <div class="table-wrap" style="margin-top:12px;">
      <table>
        <thead><tr><th>File path</th><th>What it does</th></tr></thead>
        <tbody>
          <tr><td><code>README.md</code></td><td>Quick start, CLI reference, env vars, and cloud sync guide</td></tr>
          <tr><td><code>LICENSE</code></td><td>MIT license (unlimited commercial use)</td></tr>
          <tr><td><code>Dockerfile</code></td><td>Zero-dependency Node.js container image for the smart proxy</td></tr>
          <tr><td><code>docker-compose.yml</code></td><td>Auth-protected loopback compose stack with persistent state volume</td></tr>
          <tr><td><code>cli/tokenmeter.mjs</code></td><td>Unified CLI: <code>doctor</code>, <code>sync</code>, <code>route</code>, <code>audit</code>, <code>proxy</code></td></tr>
          <tr><td><code>proxy/openai-smart-proxy.mjs</code></td><td>OpenAI + Anthropic <code>/v1/messages</code> gateway &amp; 6-workspace Swiss control plane</td></tr>
          <tr><td><code>router/smart-llm-router.mjs</code></td><td>Node.js ESM 6-tier router, DLP firewall, loop breaker, trimmer, webhooks &amp; cache</td></tr>
          <tr><td><code>router/smart-llm-router.d.ts</code></td><td>TypeScript declarations for <code>smart-llm-router.mjs</code></td></tr>
          <tr><td><code>router/smart_llm_router.py</code></td><td>Python 3.10+ stdlib HTTPS router (<code>--doctor</code>, <code>--sync</code>, <code>--classify</code>)</td></tr>
          <tr><td><code>router/bundled-tiers.json</code></td><td>Offline 6-tier routing table + ${ctx.totalModels} live prices (auto-syncs every 24h)</td></tr>
          <tr><td><code>auditor/finops-log-auditor.mjs</code></td><td>Unlimited CSV/JSON/JSONL auditor, route migration planner, prompt compressor &amp; HTML report</td></tr>
          <tr><td><code>auditor/sample-openrouter.csv</code></td><td>25-row sample OpenRouter CSV export matching auditor headers</td></tr>
          <tr><td><code>auditor/sample-usage.jsonl</code></td><td>Sample JSONL usage log for testing CLI audits offline</td></tr>
          <tr><td><code>spreadsheets/ai-saas-unit-economics-formulas.csv</code></td><td>Excel/Sheets unit-economics formulas with power-user stress test</td></tr>
          <tr><td><code>spreadsheets/FORMULA_GUIDE.md</code></td><td>Formula documentation for customizing pricing and margin assumptions</td></tr>
          <tr><td><code>prompts/20-token-compression-patterns.md</code></td><td>20 concrete before/after prompt &amp; JSON compression examples</td></tr>
          <tr><td><code>tests/run-kit-tests.mjs</code></td><td>Offline end-to-end test suite across Node, proxy, cache, auditor &amp; Python</td></tr>
        </tbody>
      </table>
    </div>

    <h2>Documentation &amp; open data</h2>
    <ul>
      <li><a href="${escapeHtml(ctx.urlFor('/docs/'))}">Setup documentation &amp; troubleshooting</a></li>
      <li><a href="${escapeHtml(ctx.urlFor('/api/router-tiers.json'))}">Daily routing tiers JSON (/api/router-tiers.json)</a></li>
      <li><a href="${escapeHtml(ctx.urlFor('/api/models.json'))}">Full model rates JSON (/api/models.json)</a></li>
      <li><a href="${escapeHtml(ctx.urlFor('/api/models.csv'))}">Full model rates CSV (/api/models.csv)</a></li>
    </ul>
  </div>`;

  return renderLayout({
    title: 'Local router & usage-log auditor',
    description: 'Run a zero-dependency OpenAI-compatible routing proxy on localhost:8787, audit CSV/JSONL usage logs locally, and cap runaway LLM spend.',
    canonicalPath: '/pro-kit/',
    activeNav: 'pro-kit',
    bodyHtml,
    ctx,
    pageData: {
      checkoutUrl: hasCheckout ? pk.checkoutUrl : '',
      priceDisplay,
      priceMap,
      cheapModel: { id: cheapModel.id, name: shortModelName(cheapModel.name), in: cheapModel.inputPer1M, out: cheapModel.outputPer1M },
      frontierModel: { id: frontierModel.id, name: shortModelName(frontierModel.name), in: frontierModel.inputPer1M, out: frontierModel.outputPer1M },
    },
    jsonLd: hasCheckout
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: pk.title || 'TokenMeter Local Router & Log Auditor',
            description: 'Zero-dependency local OpenAI-compatible smart proxy, Node.js/Python 6-tier routing SDKs, hard USD budget cap, and unlimited CSV/JSONL usage-log auditor.',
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
    ${renderBreadcrumbs([{ label: 'Home', href: '/' }, { label: 'Methodology' }], ctx.urlFor)}
    <h1>How numbers are calculated</h1>
    <p>TokenMeter publishes deterministic calculations built straight from public OpenRouter endpoint metadata. No model pays for placement, and partner links never alter rankings.</p>
    <h2>Sources &amp; formulas</h2>
    <ul>
      <li><strong>Token pricing:</strong> Pulled daily at 02:15 UTC from OpenRouter across ${ctx.totalModels} paid endpoints (aliases and duplicate variants excluded).</li>
      <li><strong>Blended rate:</strong> Weighted 3:1 input-to-output formula: <code>(Input × 3 + Output) / 4</code> per 1M tokens.</li>
      <li><strong>Value score:</strong> <code>Intelligence Index / max(Blended $/1M, $0.025)</code> where published Artificial Analysis scores exist.</li>
      <li><strong>VRAM sizing:</strong> Q4_K_M weights at <code>ceil(paramsB × 0.62 + 2.5 GB)</code>; FP16 at <code>ceil(paramsB × 2.15 + 4.0 GB)</code>, plus dynamic KV cache scaled by context and concurrency.</li>
    </ul>
    <h2>Known limits</h2>
    <p>Endpoint prices reflect list API rates, not private enterprise volume contracts. Token estimates in the browser use a lightweight local heuristic and land within roughly 5%–12% of BPE tokenizers like <code>tiktoken</code>.</p>
  </div>`;

  return renderLayout({
    title: 'Methodology & data sources',
    description: 'How TokenMeter computes blended token prices, value scores, cache discounts, and GPU VRAM sizing from public OpenRouter metadata.',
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
    <p class="meta-line">404 Not Found</p>
    <h1>Page not found</h1>
    <p class="hero-sub" style="margin:0 auto 24px;">That model or calculator route does not exist.</p>
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
      <a class="btn btn-primary" href="${escapeHtml(ctx.urlFor('/'))}">Back to simulator</a>
      <a class="btn btn-secondary" href="${escapeHtml(ctx.urlFor('/calculators/'))}">Calculators</a>
      <a class="btn btn-secondary" href="${escapeHtml(ctx.urlFor('/compare/'))}">Compare models</a>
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
    'codingIndex',
    'topArenaElo',
    'hasTools',
    'hasStructuredOutputs',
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
        m.benchmarks.codingIndex,
        m.benchmarks.topArenaElo,
        Boolean(m.modalities?.hasTools),
        Boolean(m.modalities?.hasStructuredOutputs),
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
