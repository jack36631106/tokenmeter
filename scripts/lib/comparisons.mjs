import {
  escapeHtml,
  safeJsonInline,
  formatPer1M,
  formatContext,
  shortModelName,
} from './utils.mjs';
import {
  renderLayout,
  renderBreadcrumbs,
  renderFaqSection,
  makeFaqJsonLd,
  renderProKitBanner,
  renderGpuAffiliateGrid,
} from './templates.mjs';

export function buildComparisonPairs(models) {
  const seen = new Set();
  const pairs = [];

  const addPair = (a, b, category) => {
    if (!a || !b || a.slug === b.slug) return;
    const key = [a.slug, b.slug].sort().join('::');
    if (seen.has(key)) return;
    seen.add(key);
    pairs.push({ a, b, slug: `${a.slug}-vs-${b.slug}`, category });
  };

  // Top 15 flagship / benchmarked models cross-paired (105 pairs)
  const top15 = models.slice(0, 15);
  for (let i = 0; i < top15.length; i++) {
    for (let j = i + 1; j < top15.length; j++) {
      addPair(top15[i], top15[j], 'Flagship Head-to-Head');
    }
  }

  // Top 10 open-weight vs top 6 closed-weight (60 pairs)
  const openTop = models.filter((m) => m.isOpenWeight).slice(0, 10);
  const closedTop = models.filter((m) => !m.isOpenWeight).slice(0, 6);
  for (const o of openTop) {
    for (const c of closedTop) {
      addPair(o, c, 'Open-Weight vs Proprietary');
    }
  }

  // Intra-provider flagship vs flash/mini (~20 pairs)
  const byProvider = new Map();
  for (const m of models.slice(0, 120)) {
    if (!byProvider.has(m.providerSlug)) byProvider.set(m.providerSlug, []);
    byProvider.get(m.providerSlug).push(m);
  }
  for (const list of byProvider.values()) {
    if (list.length >= 2) {
      const sorted = [...list].sort((x, y) => y.blendedPer1M - x.blendedPer1M);
      addPair(sorted[0], sorted[sorted.length - 1], 'Same-Provider Comparison');
      if (sorted.length >= 3) {
        addPair(sorted[0], sorted[1], 'Same-Provider Comparison');
      }
    }
  }

  return pairs.slice(0, 180);
}

function slimModel(m) {
  return {
    slug: m.slug,
    shortName: shortModelName(m.name),
    provider: m.provider,
    inputPer1M: m.inputPer1M,
    outputPer1M: m.outputPer1M,
    cacheReadPer1M: m.cacheReadPer1M,
    batchInputPer1M: m.batchInputPer1M,
    batchOutputPer1M: m.batchOutputPer1M,
    blendedPer1M: m.blendedPer1M,
    contextLength: m.contextLength,
  };
}

export function renderCompareHub(pairs, ctx) {
  const allSlim = ctx.priorityModels.map(slimModel);
  const optsHtml = allSlim
    .map((m) => `<option value="${escapeHtml(m.slug)}">${escapeHtml(m.shortName)} (${escapeHtml(m.provider)}) — $${m.blendedPer1M}/1M</option>`)
    .join('\n');

  const optsBHtml = allSlim
    .map((m, i) => `<option value="${escapeHtml(m.slug)}"${i === 1 ? ' selected' : ''}>${escapeHtml(m.shortName)} (${escapeHtml(m.provider)}) — $${m.blendedPer1M}/1M</option>`)
    .join('\n');

  const flagshipPairs = pairs.filter((p) => p.category === 'Flagship Head-to-Head');
  const openPairs = pairs.filter((p) => p.category === 'Open-Weight vs Proprietary');
  const samePairs = pairs.filter((p) => p.category === 'Same-Provider Comparison');

  const renderGroup = (title, list) =>
    list.length === 0
      ? ''
      : `<section class="section">
          <h2>${escapeHtml(title)} <span style="color:var(--text-dim);font-size:0.9rem;font-weight:500;">(${list.length})</span></h2>
          <div class="link-chip-grid">
            ${list
              .map(
                (p) => `<a class="link-chip" href="${escapeHtml(ctx.urlFor(`/compare/${p.slug}/`))}">
                <span>${escapeHtml(shortModelName(p.a.name))} vs ${escapeHtml(shortModelName(p.b.name))}</span>
                <span class="sub">Compare →</span>
              </a>`
              )
              .join('\n')}
          </div>
        </section>`;

  const bodyHtml = `<div class="container">
    ${renderBreadcrumbs([{ label: 'Home', href: '/' }, { label: 'Compare Models' }], ctx.urlFor)}
    <h1>Compare Any Two LLM APIs Side-by-Side</h1>
    <p class="hero-sub">Instant live pricing, context window, caching discount, and monthly cost comparison across ${escapeHtml(ctx.totalModels)} models.</p>

    <div class="card" id="custom-compare-hub">
      <div class="grid-2" style="margin-bottom:16px;">
        <div><label class="control-label" for="pick-a">Model A</label><select id="pick-a">${optsHtml}</select></div>
        <div><label class="control-label" for="pick-b">Model B</label><select id="pick-b">${optsBHtml}</select></div>
      </div>
      <div id="pick-output"></div>
    </div>

    ${renderGroup('Flagship Head-to-Head Comparisons', flagshipPairs)}
    ${renderGroup('Open-Weight vs Proprietary', openPairs)}
    ${renderGroup('Same-Provider Tiers', samePairs)}

    <div class="section">${renderProKitBanner(ctx)}</div>
  </div>`;

  return renderLayout({
    title: 'LLM API Cost & Benchmark Comparison Hub',
    description: 'Compare any two LLM APIs side-by-side: live token pricing, prompt cache savings, context windows, intelligence scores, and monthly cost differences.',
    canonicalPath: '/compare/',
    activeNav: 'compare',
    bodyHtml,
    ctx,
    extraScript: `<script>window.__TM_ALL_MODELS__=${safeJsonInline(allSlim)};</script>`,
  });
}

export function renderComparisonPage(pair, relatedPairs, ctx) {
  const { a, b } = pair;
  const nameA = shortModelName(a.name);
  const nameB = shortModelName(b.name);

  const cheaper = a.blendedPer1M <= b.blendedPer1M ? a : b;
  const pricier = a.blendedPer1M <= b.blendedPer1M ? b : a;
  const savingsPct =
    pricier.blendedPer1M > 0
      ? Math.round((1 - cheaper.blendedPer1M / pricier.blendedPer1M) * 100)
      : 0;

  const intelA = a.benchmarks.intelligenceIndex;
  const intelB = b.benchmarks.intelligenceIndex;

  let verdict = `${shortModelName(cheaper.name)} is ${savingsPct}% cheaper per blended 1M tokens (${formatPer1M(cheaper.blendedPer1M)} vs ${formatPer1M(pricier.blendedPer1M)}).`;
  if (intelA && intelB) {
    const smarter = intelA >= intelB ? a : b;
    const intelDiff = Math.abs(intelA - intelB);
    verdict += ` On Artificial Analysis Intelligence Index, ${shortModelName(smarter.name)} leads by ${intelDiff} points (${Math.max(intelA, intelB)} vs ${Math.min(intelA, intelB)}).`;
  }

  const faqs = [
    {
      q: `Is ${nameA} cheaper than ${nameB}?`,
      a: `${nameA} costs ${formatPer1M(a.inputPer1M)} input / ${formatPer1M(a.outputPer1M)} output per 1M tokens (blended ${formatPer1M(a.blendedPer1M)}). ${nameB} costs ${formatPer1M(b.inputPer1M)} input / ${formatPer1M(b.outputPer1M)} output per 1M tokens (blended ${formatPer1M(b.blendedPer1M)}). ${shortModelName(cheaper.name)} is ${savingsPct}% lower in blended token cost.`,
    },
    {
      q: `Which model has a larger context window, ${nameA} or ${nameB}?`,
      a: `${nameA} supports up to ${formatContext(a.contextLength)} tokens, while ${nameB} supports up to ${formatContext(b.contextLength)} tokens.`,
    },
    {
      q: `Can I self-host ${nameA} or ${nameB} on a cloud GPU?`,
      a:
        a.isOpenWeight || b.isOpenWeight
          ? `Yes — ${[a.isOpenWeight ? `${nameA} (~${a.vramQ4GB} GB Q4 VRAM, ${a.recommendedGpuName})` : null, b.isOpenWeight ? `${nameB} (~${b.vramQ4GB} GB Q4 VRAM, ${b.recommendedGpuName})` : null].filter(Boolean).join(' and ')} ${a.isOpenWeight && b.isOpenWeight ? 'are open-weight' : 'is open-weight'} and can be self-hosted via vLLM or Ollama.`
          : `Both ${nameA} and ${nameB} are proprietary API-only models and cannot be self-hosted directly.`,
    },
  ];

  const hasOpen = a.isOpenWeight || b.isOpenWeight;

  const bodyHtml = `<div class="container">
    ${renderBreadcrumbs([
      { label: 'Home', href: '/' },
      { label: 'Compare', href: '/compare/' },
      { label: `${nameA} vs ${nameB}` },
    ], ctx.urlFor)}

    <span class="badge badge-indigo" style="margin-bottom:8px;">${escapeHtml(pair.category)}</span>
    <h1>${escapeHtml(nameA)} vs ${escapeHtml(nameB)}: Live Cost & Benchmark Comparison</h1>
    <p class="hero-sub">${escapeHtml(verdict)}</p>

    <div class="calc-shell" id="compare-calc">
      <div class="calc-controls">
        <div class="control-group"><div class="control-label"><span>Requests / Day</span><span class="control-value" id="cc-rpd-val">10,000/day</span></div><input id="cc-rpd" type="range" min="100" max="200000" step="100" value="10000" /></div>
        <div class="control-group"><div class="control-label"><span>Avg Input Tokens</span><span class="control-value" id="cc-in-val">1,500 tok</span></div><input id="cc-in" type="range" min="100" max="32000" step="100" value="1500" /></div>
        <div class="control-group"><div class="control-label"><span>Avg Output Tokens</span><span class="control-value" id="cc-out-val">500 tok</span></div><input id="cc-out" type="range" min="50" max="8000" step="50" value="500" /></div>
        <div class="control-group"><div class="control-label"><span>Cache Hit Rate</span><span class="control-value" id="cc-cache-val">25%</span></div><input id="cc-cache" type="range" min="0" max="90" step="5" value="25" /></div>
      </div>
      <div class="card">
        <div class="result-grid">
          <div class="result-box"><div class="result-k">${escapeHtml(nameA)} / Mo</div><div class="result-v" id="cc-cost-a">—</div></div>
          <div class="result-box"><div class="result-k">${escapeHtml(nameB)} / Mo</div><div class="result-v" id="cc-cost-b">—</div></div>
          <div class="result-box highlight"><div class="result-k">Monthly Savings</div><div class="result-v" id="cc-save-mo">—</div><div class="result-s" id="cc-save-sub">—</div></div>
        </div>
        <div class="bar-list">
          <div class="bar-item">
            <div class="bar-top"><span class="bar-name">${escapeHtml(nameA)}</span><span class="bar-cost">${escapeHtml(formatPer1M(a.blendedPer1M))} / 1M blended</span></div>
            <div class="bar-track"><div class="bar-fill" id="cc-bar-a" style="width:50%;"></div></div>
          </div>
          <div class="bar-item">
            <div class="bar-top"><span class="bar-name">${escapeHtml(nameB)}</span><span class="bar-cost">${escapeHtml(formatPer1M(b.blendedPer1M))} / 1M blended</span></div>
            <div class="bar-track"><div class="bar-fill" id="cc-bar-b" style="width:50%;background:linear-gradient(90deg,#059669,#10B981);"></div></div>
          </div>
        </div>
      </div>
    </div>

    <section class="section">
      <h2>Side-by-Side Specs & Pricing</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Metric</th><th>${escapeHtml(nameA)}</th><th>${escapeHtml(nameB)}</th></tr></thead>
          <tbody>
            <tr><td>Provider</td><td>${escapeHtml(a.provider)}</td><td>${escapeHtml(b.provider)}</td></tr>
            <tr><td>Input Price / 1M</td><td class="num">${escapeHtml(formatPer1M(a.inputPer1M))}</td><td class="num">${escapeHtml(formatPer1M(b.inputPer1M))}</td></tr>
            <tr><td>Output Price / 1M</td><td class="num">${escapeHtml(formatPer1M(a.outputPer1M))}</td><td class="num">${escapeHtml(formatPer1M(b.outputPer1M))}</td></tr>
            <tr><td>Blended Price / 1M (3:1)</td><td class="num">${escapeHtml(formatPer1M(a.blendedPer1M))}</td><td class="num">${escapeHtml(formatPer1M(b.blendedPer1M))}</td></tr>
            <tr><td>Cache Read / 1M</td><td class="num">${escapeHtml(formatPer1M(a.cacheReadPer1M))}</td><td class="num">${escapeHtml(formatPer1M(b.cacheReadPer1M))}</td></tr>
            <tr><td>Batch Input / 1M</td><td class="num">${escapeHtml(formatPer1M(a.batchInputPer1M))}</td><td class="num">${escapeHtml(formatPer1M(b.batchInputPer1M))}</td></tr>
            <tr><td>Context Window</td><td class="num">${escapeHtml(formatContext(a.contextLength))}</td><td class="num">${escapeHtml(formatContext(b.contextLength))}</td></tr>
            <tr><td>Intelligence Index</td><td class="num">${intelA ?? '—'}</td><td class="num">${intelB ?? '—'}</td></tr>
            <tr><td>Weights License</td><td>${a.isOpenWeight ? 'Open-Weight' : 'Proprietary API'}</td><td>${b.isOpenWeight ? 'Open-Weight' : 'Proprietary API'}</td></tr>
            <tr><td>Est. Q4 VRAM</td><td>${a.vramQ4GB ? `${a.vramQ4GB} GB (${escapeHtml(a.recommendedGpuName)})` : '—'}</td><td>${b.vramQ4GB ? `${b.vramQ4GB} GB (${escapeHtml(b.recommendedGpuName)})` : '—'}</td></tr>
            <tr><td>Detail Pages</td><td><a href="${escapeHtml(ctx.urlFor(`/models/${a.slug}/`))}">View ${escapeHtml(nameA)} →</a></td><td><a href="${escapeHtml(ctx.urlFor(`/models/${b.slug}/`))}">View ${escapeHtml(nameB)} →</a></td></tr>
          </tbody>
        </table>
      </div>
    </section>

    ${hasOpen ? `<section class="section"><h2>Self-Host the Open-Weight Model on Cloud GPUs</h2>${renderGpuAffiliateGrid(ctx, ['runpod', 'vultr', 'digitalocean'])}</section>` : `<section class="section">${renderProKitBanner(ctx, true)}</section>`}

    ${renderFaqSection(faqs)}

    <section class="section">
      <h2>Related Comparisons</h2>
      <div class="link-chip-grid">
        ${relatedPairs
          .slice(0, 6)
          .map(
            (rp) => `<a class="link-chip" href="${escapeHtml(ctx.urlFor(`/compare/${rp.slug}/`))}">
            <span>${escapeHtml(shortModelName(rp.a.name))} vs ${escapeHtml(shortModelName(rp.b.name))}</span>
            <span class="sub">Compare →</span>
          </a>`
          )
          .join('\n')}
      </div>
    </section>
  </div>`;

  return renderLayout({
    title: `${nameA} vs ${nameB} Pricing & Cost Calculator`,
    description: `Compare ${nameA} (${formatPer1M(a.blendedPer1M)}/1M) vs ${nameB} (${formatPer1M(b.blendedPer1M)}/1M). Live monthly API cost calculator, caching savings, context windows, and benchmark scores.`,
    canonicalPath: `/compare/${pair.slug}/`,
    activeNav: 'compare',
    bodyHtml,
    ctx,
    extraScript: `<script>window.__TM_PAIR__=${safeJsonInline({ a: slimModel(a), b: slimModel(b) })};</script>`,
    jsonLd: [makeFaqJsonLd(faqs)],
  });
}
