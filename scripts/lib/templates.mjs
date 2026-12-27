import { escapeHtml, safeJsonInline, affiliateRel, formatDateShort } from './utils.mjs';

export function renderLayout({
  title,
  description,
  canonicalPath,
  bodyHtml,
  activeNav = '',
  jsonLd = [],
  ctx,
  pageData = null,
}) {
  const { siteConfig, monetization, urlFor, fullUrlFor, updatedAt, totalModels } = ctx;
  const fullTitle = title.includes(siteConfig.siteName)
    ? title
    : `${title} | ${siteConfig.siteName}`;
  const canonicalUrl = fullUrlFor(canonicalPath);
  const adsenseId = monetization?.ads?.adsenseClientId || '';

  const adsenseHead = adsenseId
    ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${escapeHtml(adsenseId)}" crossorigin="anonymous"></script>`
    : '';

  const ldScripts = (Array.isArray(jsonLd) ? jsonLd : [jsonLd])
    .filter(Boolean)
    .map(
      (obj) =>
        `<script type="application/ld+json">${safeJsonInline(obj)}</script>`
    )
    .join('\n  ');

  const pageDataScript = pageData
    ? `<script type="application/json" id="tm-page-data">${safeJsonInline(pageData)}</script>`
    : '';

  const navClass = (id) => (activeNav === id ? 'active' : '');
  const cssIntegrity = ctx.sriCss ? ` integrity="${escapeHtml(ctx.sriCss)}" crossorigin="anonymous"` : '';
  const jsIntegrity = ctx.sriJs ? ` integrity="${escapeHtml(ctx.sriJs)}" crossorigin="anonymous"` : '';
  const cspMeta = ctx.cspPolicy
    ? `<meta http-equiv="Content-Security-Policy" content="${escapeHtml(ctx.cspPolicy)}" />`
    : '';
  const allowedHosts = Array.isArray(ctx.allowedExternalHosts) ? ctx.allowedExternalHosts.join(',') : '';

  const pk = monetization?.proKit || {};
  const pkCheckoutUrl = String(pk.checkoutUrl || '').trim();
  const pkPriceDisplay = pk.priceDisplay || '$19';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  ${cspMeta}
  <meta name="referrer" content="strict-origin-when-cross-origin" />
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <meta property="og:title" content="${escapeHtml(fullTitle)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:site_name" content="${escapeHtml(siteConfig.siteName)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(fullTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <link rel="icon" type="image/svg+xml" href="${escapeHtml(urlFor('/assets/favicon.svg'))}" />
  <link rel="stylesheet" href="${escapeHtml(urlFor('/assets/style.css'))}"${cssIntegrity} />
  ${adsenseHead}
  ${ldScripts}
</head>
<body data-base-path="${escapeHtml(ctx.basePath)}" data-allowed-hosts="${escapeHtml(allowedHosts)}">
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="${escapeHtml(urlFor('/'))}">TokenMeter</a>
      <button class="quick-jump-btn" type="button" data-open-quickjump aria-label="Jump to any model or tool"><span>Find model</span> <kbd>Ctrl K</kbd></button>
      <button class="menu-toggle" type="button" aria-label="Toggle Menu" aria-expanded="false" data-menu-toggle>Menu</button>
      <nav class="nav-links" data-nav-links aria-label="Main navigation">
        <a class="${navClass('models')}" href="${escapeHtml(urlFor('/models/'))}">Models</a>
        <a class="${navClass('compare')}" href="${escapeHtml(urlFor('/compare/'))}">Compare</a>
        <a class="${navClass('calculators')}" href="${escapeHtml(urlFor('/calculators/'))}">Calculators</a>
        <a class="${navClass('docs')}" href="${escapeHtml(urlFor('/docs/'))}">Docs</a>
        <a class="nav-cta ${navClass('pro-kit')}" href="${escapeHtml(urlFor('/pro-kit/'))}">Local router</a>
      </nav>
    </div>
  </header>

  <main>
    ${bodyHtml}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col">
          <a class="brand" href="${escapeHtml(urlFor('/'))}" style="display:inline-block;margin-bottom:10px;">TokenMeter</a>
          <p style="font-size:0.875rem;color:var(--text-muted);margin:0 0 10px;max-inline-size:34ch;">
            Daily OpenRouter list rates, GPU memory math, and local request-routing tools across ${escapeHtml(totalModels)} endpoints.
          </p>
          <p style="font-size:0.8125rem;color:var(--text-dim);margin:0;">
            Synced ${escapeHtml(formatDateShort(updatedAt))} UTC
          </p>
        </div>
        <div class="footer-col">
          <h4>Tools</h4>
          <ul>
            <li><a href="${escapeHtml(urlFor('/'))}">Cost simulator</a></li>
            <li><a href="${escapeHtml(urlFor('/compare/'))}">Model comparator</a></li>
            <li><a href="${escapeHtml(urlFor('/calculators/llm-vram-gpu-calculator/'))}">VRAM and GPU sizing</a></li>
            <li><a href="${escapeHtml(urlFor('/calculators/n8n-dify-self-hosted-vps/'))}">n8n and Dify VPS</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Open data</h4>
          <ul>
            <li><a href="${escapeHtml(urlFor('/api/models.json'))}">Models JSON</a></li>
            <li><a href="${escapeHtml(urlFor('/api/router-tiers.json'))}">Router tiers JSON</a></li>
            <li><a href="${escapeHtml(urlFor('/api/models.csv'))}">Models CSV</a></li>
            <li><a href="${escapeHtml(urlFor('/llms.txt'))}">llms.txt</a></li>
            <li><a href="${escapeHtml(urlFor('/sitemap.xml'))}">Sitemap XML</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Documentation &amp; legal</h4>
          <ul>
            <li><a href="${escapeHtml(urlFor('/pro-kit/'))}">Local router &amp; auditor</a></li>
            <li><a href="${escapeHtml(urlFor('/docs/'))}">Setup documentation</a></li>
            <li><a href="${escapeHtml(urlFor('/about/'))}">Methodology</a></li>
            <li><a href="${escapeHtml(urlFor('/security/'))}">Security &amp; payments</a></li>
            <li><a href="${escapeHtml(urlFor('/privacy/'))}">Privacy policy</a></li>
            <li><a href="${escapeHtml(urlFor('/terms/'))}">Terms &amp; disclosure</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getUTCFullYear()} ${escapeHtml(siteConfig.siteName)}. Pricing sourced from public OpenRouter model endpoints.</span>
        <span>Some cloud GPU and VPS links may earn a referral commission at no extra cost to you.</span>
      </div>
    </div>
  </footer>
  <dialog class="tm-dialog" id="tm-quick-dialog" closedby="any" aria-labelledby="tm-qj-title">
    <div class="tm-dialog-head">
      <h2 id="tm-qj-title" class="sr-only">Jump to model or tool</h2>
      <input type="search" id="tm-qj-input" class="qj-input" placeholder="Type a model ID, provider, or tool (e.g. opus, deepseek, vram, audit)…" autocomplete="off" autofocus />
      <button type="button" class="btn btn-secondary btn-xs" data-close-dialog>Esc</button>
    </div>
    <div class="qj-results" id="tm-qj-results" role="listbox" aria-label="Quick jump results"></div>
    <div class="tm-dialog-foot"><span>Arrow keys select · Enter opens · Esc closes</span><span>Live index: ${escapeHtml(totalModels)} models</span></div>
  </dialog>
  <dialog class="tm-dialog" id="tm-gate-dialog" closedby="any" aria-labelledby="tm-gate-title">
    <div class="tm-dialog-head">
      <h2 id="tm-gate-title" style="font-size:1.08rem;margin:0;">Local proxy setup &amp; cost summary</h2>
      <button type="button" class="btn btn-secondary btn-xs" data-close-dialog>Close</button>
    </div>
    <div class="tm-dialog-body">
      <p id="tm-gate-summary" class="tm-gate-summary"></p>
      <div class="code-block" style="margin-block:14px;">
        <div class="code-head"><span>Terminal &amp; OpenAI SDK (http://127.0.0.1:8787/v1)</span></div>
        <pre id="tm-gate-config"></pre>
      </div>
      <div class="tm-gate-actions">
        <button type="button" class="btn btn-secondary btn-sm" id="tm-gate-copy-basic">Copy basic summary</button>
        <a class="btn btn-secondary btn-sm" href="${escapeHtml(urlFor('/pro-kit/#log-auditor'))}">Test 20-row log audit</a>
        ${
          pkCheckoutUrl
            ? `<a class="btn btn-primary btn-sm" href="${escapeHtml(pkCheckoutUrl)}" target="_blank" rel="noopener noreferrer" data-verified-external="1">Get local kit (${escapeHtml(pkPriceDisplay)})</a>`
            : `<a class="btn btn-primary btn-sm" href="${escapeHtml(urlFor('/pro-kit/'))}">View local kit</a>`
        }
      </div>
      <p class="tm-gate-note">Uses the real <code>cli/tokenmeter.mjs proxy</code> commands and env vars (<code>OPENROUTER_API_KEY</code>, <code>TOKENMETER_DAILY_BUDGET_USD</code>, <code>TOKENMETER_MONTHLY_BUDGET_USD</code>). Budget state lives in <code>~/.tokenmeter/budget-ledger.json</code>; run <code>node cli/tokenmeter.mjs audit &lt;file&gt; --html report.html</code> for unlimited logs.</p>
    </div>
  </dialog>
  <div class="toast" id="tm-toast" role="status" aria-live="polite"></div>
  ${pageDataScript}
  <script src="${escapeHtml(urlFor('/assets/app.js'))}"${jsIntegrity} defer></script>
</body>
</html>`;
}

export function renderBreadcrumbs(items, urlFor) {
  return `<nav class="breadcrumbs" aria-label="Breadcrumb">${items
    .map((item, i) => {
      if (i === items.length - 1 || !item.href) {
        return `<span>${escapeHtml(item.label)}</span>`;
      }
      return `<a href="${escapeHtml(urlFor(item.href))}">${escapeHtml(item.label)}</a><span class="sep">/</span>`;
    })
    .join('')}</nav>`;
}

export function renderFaqSection(faqs) {
  if (!faqs || faqs.length === 0) return '';
  return `<section class="section">
    <h2>Frequently asked questions</h2>
    <div class="faq-list">
      ${faqs
        .map(
          (f, idx) => `<details class="faq-item"${idx === 0 ? ' open' : ''}>
        <summary>${escapeHtml(f.q)}</summary>
        <p>${escapeHtml(f.a)}</p>
      </details>`
        )
        .join('\n')}
    </div>
  </section>`;
}

export function makeFaqJsonLd(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a,
      },
    })),
  };
}

export function renderProKitBanner(ctx) {
  const { monetization, urlFor } = ctx;
  const pk = monetization.proKit || {};
  const hasCheckout = Boolean(pk.checkoutUrl && pk.checkoutUrl.trim());
  const priceDisplay = pk.priceDisplay || '$19';
  const ctaHref = hasCheckout ? pk.checkoutUrl : urlFor('/pro-kit/');
  const ctaAttrs = hasCheckout
    ? `target="_blank" rel="noopener noreferrer" data-verified-external="1"`
    : '';
  const ctaLabel = hasCheckout ? `Get local kit (${priceDisplay})` : 'View local kit';
  const terms = hasCheckout
    ? `${priceDisplay} one-time · Node.js & Python stdlib · MIT license`
    : 'Free CSV and JSON dataset available';

  return `<div class="offer-sheet">
    <div>
      <h3>Stop paying frontier rates for routine prompts</h3>
      <p>Run a zero-dependency proxy on localhost:8787. Short classification and extraction turns route to sub-$0.30/1M models, hard turns stay on your primary model, and a local USD cap blocks runaway loops.</p>
    </div>
    <div class="offer-actions">
      <div class="offer-btns">
        <a class="btn btn-secondary" href="${escapeHtml(urlFor('/pro-kit/#log-auditor'))}">Test log auditor</a>
        <a class="btn btn-primary" href="${escapeHtml(ctaHref)}" ${ctaAttrs}>${escapeHtml(ctaLabel)}</a>
      </div>
      <p class="offer-terms">${escapeHtml(terms)}</p>
    </div>
  </div>`;
}

export function renderGpuAffiliateGrid(ctx, providerKeys = ['runpod', 'vultr', 'digitalocean']) {
  const aff = ctx.monetization.affiliates || {};
  const shortLabel = {
    runpod: 'Open RunPod',
    vultr: 'Open Vultr',
    digitalocean: 'Open DigitalOcean',
    hostinger: 'Open Hostinger',
  };
  const items = providerKeys.map((k) => ({ key: k, ...aff[k] })).filter((x) => x.url);
  return `<div class="grid-3">
    ${items
      .map(
        (p) => `<div class="gpu-card">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;">
        <span class="gpu-card-title">${escapeHtml(p.name)}</span>
        <span class="gpu-card-meta">${p.isAffiliate ? 'Partner link' : 'Official link'}</span>
      </div>
      <p>${escapeHtml(p.badge)}</p>
      <a class="btn btn-secondary btn-sm" style="align-self:flex-start;" href="${escapeHtml(p.url)}" target="_blank" rel="${affiliateRel(p)}" data-verified-external="1">${escapeHtml(shortLabel[p.key] || 'Open provider')}</a>
    </div>`
      )
      .join('\n')}
  </div>`;
}

export function renderAdSlot(ctx, placement = 'inline') {
  const ads = ctx.monetization.ads || {};
  if (ads.ethicalAdsPublisherId) {
    return `<div class="ad-slot" data-ea-publisher="${escapeHtml(ads.ethicalAdsPublisherId)}" data-ea-type="text" data-placement="${escapeHtml(placement)}"></div>`;
  }
  return '';
}
