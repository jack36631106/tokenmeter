import { escapeHtml, safeJsonInline, affiliateRel, formatDateShort } from './utils.mjs';

function logoSvg() {
  return `<svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="#0F172A"/>
    <rect x="1" y="1" width="30" height="30" rx="7" stroke="#6366F1" stroke-opacity="0.65" stroke-width="1.5"/>
    <path d="M7 22V14M13 22V10M19 22V15M25 22V8" stroke="#6366F1" stroke-width="3" stroke-linecap="round"/>
    <circle cx="25" cy="8" r="2.5" fill="#10B981"/>
  </svg>`;
}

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

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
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
      <a class="brand" href="${escapeHtml(urlFor('/'))}">
        ${logoSvg()}
        <span>TokenMeter</span>
        <span class="live-pill">Live</span>
      </a>
      <button class="menu-toggle" type="button" aria-label="Toggle Menu" data-menu-toggle>Menu</button>
      <nav class="nav-links" data-nav-links aria-label="Main navigation">
        <a class="${navClass('home')}" href="${escapeHtml(urlFor('/'))}">Leaderboard</a>
        <a class="${navClass('compare')}" href="${escapeHtml(urlFor('/compare/'))}">Compare Models</a>
        <a class="${navClass('calculators')}" href="${escapeHtml(urlFor('/calculators/'))}">Calculators</a>
        <a class="${navClass('models')}" href="${escapeHtml(urlFor('/models/'))}">Models</a>
        <a class="nav-cta ${navClass('pro-kit')}" href="${escapeHtml(urlFor('/pro-kit/'))}">FinOps Pro Kit</a>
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
          <a class="brand" href="${escapeHtml(urlFor('/'))}" style="margin-bottom:10px;">
            ${logoSvg()}
            <span>TokenMeter</span>
          </a>
          <p style="font-size:0.84rem;color:var(--text-dim);margin:0 0 10px;max-width:340px;">
            Automated daily LLM API pricing, prompt caching, open-weight GPU VRAM, and self-hosting break-even calculators covering ${escapeHtml(totalModels)} live models.
          </p>
          <p style="font-size:0.78rem;color:var(--text-dim);margin:0;">
            Last synced: <strong style="color:var(--text-muted);">${escapeHtml(formatDateShort(updatedAt))} (UTC)</strong>
          </p>
        </div>
        <div class="footer-col">
          <h4>Tools</h4>
          <ul>
            <li><a href="${escapeHtml(urlFor('/'))}">Pricing Leaderboard</a></li>
            <li><a href="${escapeHtml(urlFor('/compare/'))}">Model Comparator</a></li>
            <li><a href="${escapeHtml(urlFor('/calculators/llm-vram-gpu-calculator/'))}">VRAM & GPU Sizing</a></li>
            <li><a href="${escapeHtml(urlFor('/calculators/n8n-dify-self-hosted-vps/'))}">n8n / Dify VPS Calc</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Open Data</h4>
          <ul>
            <li><a href="${escapeHtml(urlFor('/api/models.json'))}">Live JSON API</a></li>
            <li><a href="${escapeHtml(urlFor('/api/router-tiers.json'))}">Router Tiers API</a></li>
            <li><a href="${escapeHtml(urlFor('/api/models.csv'))}">Download CSV Dataset</a></li>
            <li><a href="${escapeHtml(urlFor('/llms.txt'))}">llms.txt (For AI Agents)</a></li>
            <li><a href="${escapeHtml(urlFor('/sitemap.xml'))}">Sitemap XML</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Company & Legal</h4>
          <ul>
            <li><a href="${escapeHtml(urlFor('/pro-kit/'))}">FinOps Pro Kit</a></li>
            <li><a href="${escapeHtml(urlFor('/docs/'))}">Pro Kit Docs</a></li>
            <li><a href="${escapeHtml(urlFor('/about/'))}">About & Methodology</a></li>
            <li><a href="${escapeHtml(urlFor('/security/'))}">Security & Payment Safety</a></li>
            <li><a href="${escapeHtml(urlFor('/privacy/'))}">Privacy Policy</a></li>
            <li><a href="${escapeHtml(urlFor('/terms/'))}">Terms & Affiliate Disclosure</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getUTCFullYear()} ${escapeHtml(siteConfig.siteName)}. Live pricing sourced from public OpenRouter model endpoints.</span>
        <span>Disclosure: Some cloud GPU/VPS links may earn a referral commission at zero extra cost to you.</span>
      </div>
    </div>
  </footer>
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
    <h2>Frequently Asked Questions</h2>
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

export function renderProKitBanner(ctx, compact = false) {
  const { monetization, urlFor } = ctx;
  const pk = monetization.proKit || {};
  const hasCheckout = Boolean(pk.checkoutUrl && pk.checkoutUrl.trim());
  const ctaHref = hasCheckout ? pk.checkoutUrl : urlFor('/pro-kit/');
  const ctaAttrs = hasCheckout
    ? `target="_blank" rel="noopener noreferrer" data-verified-external="1"`
    : '';
  const ctaLabel = hasCheckout
    ? `Get Pro Kit (${pk.priceDisplay || '$19'})`
    : 'Explore Pro Kit & Free CSV';

  return `<div class="cta-banner" style="${compact ? 'padding:16px 18px;' : ''}">
    <div>
      <span class="badge badge-emerald" style="margin-bottom:8px;">${hasCheckout ? 'Production FinOps Bundle' : 'Early Access + Free Data Export'}</span>
      <h3 style="margin:0 0 4px;font-size:${compact ? '1rem' : '1.16rem'};color:#fff;">${escapeHtml(pk.title || '2027 LLM FinOps & Smart Cost-Router Pro Kit')}</h3>
      <p style="margin:0;color:var(--text-muted);font-size:0.88rem;max-width:620px;">
        Drop-in OpenAI-compatible smart proxy with live dashboard, daily cloud-synced 6-tier routing table, Node/TS + Python streaming SDKs, CSV/JSONL→HTML log auditor, formula spreadsheet &amp; 20 Before/After prompt blueprints.
      </p>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <a class="btn btn-emerald" href="${escapeHtml(ctaHref)}" ${ctaAttrs}>${escapeHtml(ctaLabel)}</a>
      ${hasCheckout ? `<a class="btn btn-secondary" href="${escapeHtml(urlFor('/pro-kit/'))}">Details</a>` : ''}
    </div>
  </div>`;
}

export function renderGpuAffiliateGrid(ctx, providerKeys = ['runpod', 'vultr', 'digitalocean']) {
  const aff = ctx.monetization.affiliates || {};
  const items = providerKeys.map((k) => ({ key: k, ...aff[k] })).filter((x) => x.url);
  return `<div class="grid-3">
    ${items
      .map(
        (p) => `<div class="gpu-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <strong style="color:#fff;font-size:0.96rem;">${escapeHtml(p.name)}</strong>
        <span class="badge badge-amber">${p.isAffiliate ? 'Partner' : 'Recommended'}</span>
      </div>
      <p>${escapeHtml(p.badge)}</p>
      <a class="btn btn-amber btn-sm" href="${escapeHtml(p.url)}" target="_blank" rel="${affiliateRel(p)}" data-verified-external="1">${escapeHtml(p.cta)}</a>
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
