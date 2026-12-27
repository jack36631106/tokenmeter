export const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <rect width="32" height="32" rx="6" fill="#171715"/>
  <path d="M8 10h16M16 10v13" stroke="#FAF9F5" stroke-width="2.75" stroke-linecap="square"/>
  <path d="M11 23h10" stroke="#FAF9F5" stroke-width="2" stroke-linecap="square"/>
</svg>`;

export const SITE_CSS = `
:root {
  color-scheme: light;
  --bg: #FAF9F5;
  --bg-elevated: #F1EFE9;
  --surface: #FAF9F5;
  --surface-raised: #FFFFFF;
  --surface-hover: #F2EFE8;
  --border: #E2DFD7;
  --border-strong: #B5B0A4;
  --rule-ink: #171715;
  --text: #171715;
  --text-muted: #52504A;
  --text-dim: #706D65;
  --accent: #171715;
  --accent-fg: #FAF9F5;
  --accent-hover: #2E2D2A;
  --link: #0F5441;
  --link-hover: #08382B;
  --signal: #0D6B4F;
  --warn: #944E08;
  --bar-neutral: #8A857B;
  --bar-track: #EAE6DD;
  --radius: 6px;
  --radius-sm: 4px;
  --max-w: 1160px;
  --font: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 80px; }
section[id] { scroll-margin-top: 80px; }
body {
  margin: 0;
  font-family: var(--font);
  background: var(--bg);
  color: var(--text);
  font-size: 16px;
  line-height: 1.62;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
  min-block-size: 100dvh;
  overflow-x: clip;
  display: flex;
  flex-direction: column;
}

a { color: var(--link); text-decoration: none; }
a:hover { color: var(--link-hover); text-decoration: underline; text-underline-offset: 3px; }
img, svg { display: block; max-inline-size: 100%; }
code, pre, .mono { font-family: var(--mono); }
.num { font-variant-numeric: tabular-nums lining-nums; }
.sr-only {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
.text-strong { color: var(--text); font-weight: 650; }
.text-muted { color: var(--text-muted); }
.text-dim { color: var(--text-dim); }
.text-signal { color: var(--signal); font-weight: 650; }
.text-warn { color: var(--warn); font-weight: 650; }

.container { inline-size: 100%; max-inline-size: var(--max-w); min-inline-size: 0; margin-inline: auto; padding-inline: 28px; }
main { flex: 1 0 auto; min-inline-size: 0; max-inline-size: 100%; padding-block-end: 104px; }

:focus-visible {
  outline: 2px solid var(--text);
  outline-offset: 2px;
}

/* Header — quiet translucent warm paper bar */
.site-header {
  position: sticky;
  inset-block-start: 0;
  z-index: 50;
  background: rgba(250, 249, 245, 0.94);
  backdrop-filter: blur(8px);
  border-block-end: 1px solid var(--border);
}
.header-inner {
  display: flex;
  align-items: safe center;
  justify-content: space-between;
  block-size: 62px;
  gap: 18px;
}
.brand {
  color: var(--text);
  font-weight: 760;
  font-size: 1.05rem;
  letter-spacing: -0.03em;
  text-decoration: none;
  flex-shrink: 0;
}
.brand:hover { color: var(--text); text-decoration: none; opacity: 0.72; }

.quick-jump-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 4px 2px;
  border: none;
  border-block-end: 1px solid var(--border-strong);
  border-radius: 0;
  background: transparent;
  color: var(--text-muted);
  font-size: 0.84rem;
  font-family: var(--font);
  cursor: pointer;
  margin-inline-end: auto;
  white-space: nowrap;
}
.quick-jump-btn:hover { color: var(--text); border-block-end-color: var(--rule-ink); }
.quick-jump-btn kbd {
  font-family: var(--mono);
  font-size: 0.72rem;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--text-dim);
}

.nav-links { display: flex; align-items: safe center; gap: 2px; }
.nav-links a {
  color: var(--text-muted);
  font-size: 0.92rem;
  font-weight: 500;
  padding: 7px 11px;
  border-radius: var(--radius-sm);
  text-decoration: none;
  white-space: nowrap;
}
.nav-links a:hover { color: var(--text); background: var(--bg-elevated); text-decoration: none; }
.nav-links a.active { color: var(--text); font-weight: 680; }
.nav-links a.nav-cta {
  background: var(--accent);
  color: var(--accent-fg);
  font-weight: 600;
  margin-inline-start: 10px;
  padding: 7px 14px;
}
.nav-links a.nav-cta:hover {
  background: var(--accent-hover);
  color: var(--accent-fg);
  text-decoration: none;
}
.menu-toggle {
  display: none;
  background: transparent;
  border: 1px solid var(--border-strong);
  color: var(--text);
  border-radius: var(--radius-sm);
  padding: 7px 12px;
  font-size: 0.875rem;
  font-weight: 600;
  font-family: var(--font);
  cursor: pointer;
}

/* Native Dialogs (Modern Web Guidance) — opaque raised paper */
dialog:modal { overscroll-behavior: contain; }
dialog::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  background: rgba(23, 23, 21, 0.42);
}
dialog.tm-dialog {
  inline-size: min(640px, calc(100vw - 24px));
  max-block-size: min(84vh, 720px);
  padding: 0;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius);
  background: var(--surface-raised);
  color: var(--text);
  box-shadow: 0 24px 60px rgba(23, 23, 21, 0.18);
}
dialog.tm-dialog[open] {
  display: flex;
  flex-direction: column;
}
.tm-dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-block-end: 1px solid var(--border);
  background: var(--bg);
}
.tm-dialog-body {
  padding: 18px;
  overflow-y: auto;
}
.tm-dialog-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 18px;
  border-block-start: 1px solid var(--border);
  font-size: 0.78rem;
  color: var(--text-dim);
  background: var(--bg);
}
.qj-input {
  flex: 1 1 auto;
  min-inline-size: 0;
  border: none !important;
  background: transparent !important;
  padding: 6px 2px !important;
  font-size: 0.96rem !important;
  outline: none;
}
.qj-results {
  overflow-y: auto;
  max-block-size: 380px;
  padding: 6px;
}
.qj-item {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding: 9px 10px;
  border-radius: var(--radius-sm);
  color: var(--text);
  text-decoration: none;
  font-size: 0.9rem;
}
.qj-item:hover,
.qj-item[aria-selected="true"] {
  background: var(--bg-elevated);
  color: var(--text);
  text-decoration: none;
}
.qj-item-sub {
  font-size: 0.78rem;
  color: var(--text-dim);
  font-family: var(--mono);
  white-space: nowrap;
}
.qj-empty { padding: 20px 12px; font-size: 0.875rem; color: var(--text-dim); margin: 0; }
.tm-gate-summary { margin: 0; font-size: 0.9375rem; color: var(--text-muted); line-height: 1.55; }
.tm-gate-summary strong { color: var(--text); }
.tm-gate-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-block-start: 14px; }
.tm-gate-note { margin: 12px 0 0; font-size: 0.8125rem; color: var(--text-dim); line-height: 1.5; }

/* Breadcrumbs */
.breadcrumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.84rem;
  color: var(--text-dim);
  margin-block: 26px 14px;
}
.breadcrumbs a { color: var(--text-muted); }
.breadcrumbs span.sep { color: var(--border-strong); }

/* Headings & Hero */
.hero { padding-block: 48px 16px; }
h1 {
  font-size: clamp(2.1rem, 4vw, 3.1rem);
  line-height: 1.06;
  letter-spacing: -0.035em;
  margin: 0 0 14px;
  font-weight: 760;
  text-wrap: balance;
  max-inline-size: 22ch;
}
.prose h1, .container > h1 { max-inline-size: 28ch; }
h2 {
  font-size: clamp(1.375rem, 2.2vw, 1.65rem);
  line-height: 1.18;
  letter-spacing: -0.025em;
  margin: 0 0 8px;
  font-weight: 720;
  text-wrap: balance;
}
h3 { font-size: 1.05rem; line-height: 1.3; margin: 0 0 8px; font-weight: 660; }
.hero-sub {
  font-size: 1.0625rem;
  color: var(--text-muted);
  max-inline-size: 62ch;
  margin: 0 0 28px;
  text-wrap: pretty;
}
.meta-line { font-size: 0.875rem; color: var(--text-dim); margin: 0 0 8px; }

/* Open Guided 3-step workflow strip */
.workflow-stepper {
  display: flex;
  flex-wrap: wrap;
  gap: 14px 36px;
  border-block-start: 1px solid var(--border);
  padding: 14px 0 22px;
  margin-block-end: 0;
}
.workflow-step {
  flex: 1 1 200px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 0.875rem;
  color: var(--text-muted);
}
.workflow-step strong { color: var(--text); font-size: 0.875rem; font-weight: 680; }
.workflow-step span { font-size: 0.8125rem; color: var(--text-dim); line-height: 1.45; }

/* Summary Strip & inline note */
.ledger-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: safe center;
  justify-content: space-between;
  gap: 12px 32px;
  padding-block: 16px;
  margin-block-start: 32px;
  border-block: 1px solid var(--border);
  font-size: 0.9rem;
}
.ledger-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 26px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.ledger-metrics strong { color: var(--text); font-weight: 680; }
.inline-note {
  display: flex;
  flex-wrap: wrap;
  align-items: safe center;
  justify-content: space-between;
  gap: 10px 24px;
  padding-block: 14px;
  border-block-end: 1px solid var(--border);
  font-size: 0.9rem;
  color: var(--text-muted);
}
.inline-note-actions { display: flex; flex-wrap: wrap; gap: 18px; align-items: center; }
.inline-note-actions a { font-weight: 600; white-space: nowrap; }

/* Open Horizontal Big-Number Strips (zero boxed stat tiles) */
.stats-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 20px 44px;
  padding-block: 18px 22px;
  margin-block: 18px 28px;
  border-block: 1px solid var(--border);
}
.stat-card { flex: 1 1 150px; min-inline-size: 0; }
.stat-label { font-size: 0.8125rem; color: var(--text-dim); font-weight: 500; }
.stat-value {
  font-size: clamp(1.5rem, 2.4vw, 2rem);
  font-weight: 720;
  color: var(--text);
  margin-block-start: 2px;
  letter-spacing: -0.03em;
  line-height: 1.15;
  font-variant-numeric: tabular-nums lining-nums;
}
.stat-sub { font-size: 0.8125rem; color: var(--text-muted); margin-block-start: 3px; }

/* Sections & Unboxed Surfaces */
.section { margin-block-start: 64px; min-inline-size: 0; }
.section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 24px;
  margin-block-end: 18px;
}
.section-desc { color: var(--text-muted); font-size: 0.9375rem; margin: 0; max-inline-size: 62ch; text-wrap: pretty; }
.card {
  background: transparent;
  border: none;
  border-radius: 0;
  padding: 0;
  min-inline-size: 0;
  box-shadow: none;
}

.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px; }
.grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; }

/* Editorial 2-column hairline index */
.index-ledger {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-block-start: 1.5px solid var(--rule-ink);
}
.index-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 20px 28px 20px 0;
  border-block-end: 1px solid var(--border);
  color: inherit;
  text-decoration: none;
}
.index-row:nth-child(even) {
  padding-inline-start: 28px;
  padding-inline-end: 0;
  border-inline-start: 1px solid var(--border);
}
.index-row:hover { background: var(--surface-hover); text-decoration: none; }
.index-row-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.index-row-title { font-size: 1rem; font-weight: 660; color: var(--text); }
.index-row:hover .index-row-title { color: var(--link); }
.index-row-meta { font-size: 0.78rem; color: var(--text-dim); white-space: nowrap; }
.index-row-desc { font-size: 0.9rem; color: var(--text-muted); margin: 0; line-height: 1.5; }

/* Open 3-column guided tracks (/calculators/) */
.track-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 36px;
  border-block-start: 1.5px solid var(--rule-ink);
  padding-block-start: 20px;
  margin-block: 16px 36px;
}
.track-card { display: flex; flex-direction: column; gap: 6px; }
.track-card h2 { font-size: 1.02rem; margin: 0; }
.track-card p { font-size: 0.875rem; color: var(--text-muted); margin: 0 0 8px; line-height: 1.5; }
.track-card ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; font-size: 0.89rem; }

/* Open hairline defaults ledger (/models/) */
.shortlist-grid {
  display: flex;
  flex-direction: column;
  border-block-start: 1.5px solid var(--rule-ink);
  margin-block: 14px 24px;
}
.shortlist-card {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr) 230px;
  gap: 8px 28px;
  align-items: baseline;
  padding-block: 20px;
  border-block-end: 1px solid var(--border);
}
.shortlist-role { font-size: 0.82rem; font-weight: 660; color: var(--signal); line-height: 1.4; }
.shortlist-main { min-inline-size: 0; }
.shortlist-title { font-size: 1.08rem; font-weight: 720; color: var(--text); }
.shortlist-title:hover { color: var(--link); }
.shortlist-id { font-family: var(--mono); font-size: 0.78rem; color: var(--text-dim); margin-inline-start: 8px; overflow-wrap: anywhere; }
.shortlist-rate {
  font-family: var(--mono);
  font-size: 0.82rem;
  color: var(--text);
  font-variant-numeric: tabular-nums;
  text-align: right;
  line-height: 1.5;
}
.shortlist-note { margin: 5px 0 0; font-size: 0.89rem; color: var(--text-muted); line-height: 1.5; max-inline-size: 62ch; }

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 16px;
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
  font-weight: 600;
  font-family: var(--font);
  border: 1px solid transparent;
  cursor: pointer;
  transition: transform 120ms ease, opacity 120ms ease;
  text-decoration: none;
  line-height: 1.2;
  white-space: nowrap;
}
.btn:hover { text-decoration: none; }
.btn:active { transform: scale(0.98); }
.btn-primary, .btn-emerald { background: var(--accent); color: var(--accent-fg); }
.btn-primary:hover, .btn-emerald:hover { background: var(--accent-hover); color: var(--accent-fg); }
.btn-amber { background: transparent; border-color: var(--border-strong); color: var(--text); }
.btn-secondary { background: transparent; border-color: var(--border-strong); color: var(--text); }
.btn-secondary:hover { background: var(--bg-elevated); border-color: var(--rule-ink); color: var(--text); }
.btn-sm { padding: 7px 13px; font-size: 0.85rem; }
.btn-xs { padding: 5px 10px; font-size: 0.78rem; }

/* Quiet inline metadata tags */
.badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 3px;
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
  background: var(--bg-elevated);
  color: var(--text-muted);
}

/* Open Split-Canvas Interactive Calculator Desk */
.calc-shell {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  gap: 44px;
  align-items: start;
  min-inline-size: 0;
  padding-block-start: 24px;
  border-block-start: 1.5px solid var(--rule-ink);
}
.calc-shell > * { min-inline-size: 0; }
.calc-controls {
  padding-inline-end: 32px;
  border-inline-end: 1px solid var(--border);
}
.control-group { margin-block-end: 16px; }
.control-group:last-child { margin-block-end: 0; }
.control-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.84rem;
  font-weight: 550;
  color: var(--text);
  margin-block-end: 6px;
}
.control-value {
  font-family: var(--mono);
  font-size: 0.8rem;
  font-weight: 620;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
input[type="range"] { inline-size: 100%; accent-color: var(--text); cursor: pointer; block-size: 6px; }
input[type="text"], input[type="number"], input[type="search"], select {
  inline-size: 100%;
  background: var(--surface-raised);
  border: 1px solid var(--border-strong);
  color: var(--text);
  border-radius: var(--radius-sm);
  padding: 8px 11px;
  font-size: 0.9rem;
  font-family: var(--font);
  min-block-size: 38px;
}
input[type="text"]:focus, input[type="number"]:focus, input[type="search"]:focus, select:focus {
  border-color: var(--rule-ink);
}
.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0 2px;
  border-block-start: 1px solid var(--border);
  cursor: pointer;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text);
}
.toggle-row input { inline-size: auto; accent-color: var(--signal); transform: scale(1.1); }

/* Open Horizontal Result Readouts */
.result-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 18px 40px;
  padding-block: 6px 20px;
  margin-block-end: 18px;
  border-block-end: 1px solid var(--border);
}
.result-box { flex: 1 1 140px; min-inline-size: 0; }
.result-k { font-size: 0.8rem; color: var(--text-dim); font-weight: 500; }
.result-v {
  font-size: clamp(1.45rem, 2.3vw, 1.9rem);
  font-weight: 720;
  color: var(--text);
  font-variant-numeric: tabular-nums lining-nums;
  letter-spacing: -0.03em;
  line-height: 1.15;
  margin-block-start: 3px;
}
.result-box.highlight .result-v { color: var(--signal); }
.result-box.warn .result-v { color: var(--warn); }
.result-s { font-size: 0.8rem; color: var(--text-muted); margin-block-start: 3px; }

/* Borderless Typographic Preset & Unit Switches */
.preset-row { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-block-end: 16px; }
.preset-btn {
  padding: 4px 0;
  font-size: 0.84rem;
  font-weight: 500;
  font-family: var(--font);
  border: none;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  white-space: nowrap;
}
.preset-btn:hover { color: var(--text); }
.preset-btn.active {
  color: var(--text);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 5px;
  text-decoration-thickness: 2px;
}

.calc-head-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px 16px;
  margin-block-end: 14px;
}
.unit-seg { display: inline-flex; flex-wrap: wrap; gap: 14px; }
.unit-btn {
  padding: 4px 0;
  font-size: 0.84rem;
  font-weight: 500;
  font-family: var(--font);
  border: none;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  white-space: nowrap;
}
.unit-btn:hover { color: var(--text); }
.unit-btn.active {
  color: var(--text);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 5px;
  text-decoration-thickness: 2px;
}
.util-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

details.prompt-drawer {
  margin-block-start: 14px;
  padding-block-start: 12px;
  border-block-start: 1px solid var(--border);
}
details.prompt-drawer summary {
  cursor: pointer;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--text);
  list-style: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
details.prompt-drawer summary::-webkit-details-marker { display: none; }
details.prompt-drawer summary::after { content: "+"; color: var(--text-dim); font-size: 1rem; font-weight: 400; }
details.prompt-drawer[open] summary::after { content: "−"; }
textarea.prompt-box {
  inline-size: 100%;
  min-block-size: 92px;
  margin-block: 8px 6px;
  resize: vertical;
  font-family: var(--mono);
  font-size: 0.8125rem;
  line-height: 1.5;
  background: var(--surface-raised);
  color: var(--text);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 9px 11px;
}
textarea.prompt-box:focus { border-color: var(--rule-ink); }
.prompt-stats {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

/* Cost Bars */
.calc-summary {
  margin: 0 0 18px;
  font-size: 0.96rem;
  color: var(--text-muted);
  line-height: 1.55;
  padding-block-end: 14px;
  border-block-end: 1px solid var(--border);
}
.calc-summary strong { color: var(--text); }
.bar-list { display: flex; flex-direction: column; gap: 11px; }
.bar-item { padding-block-end: 11px; border-block-end: 1px solid var(--border); }
.bar-item:last-child { padding-block-end: 0; border-block-end: none; }
.bar-top { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin-block-end: 5px; font-size: 0.92rem; }
.bar-name { font-weight: 600; color: var(--text); display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.bar-name a { color: var(--text); }
.bar-name a:hover { color: var(--link); }
.bar-cost { font-family: var(--mono); font-weight: 650; color: var(--text); font-variant-numeric: tabular-nums; white-space: nowrap; }
.bar-item.winner .bar-cost { color: var(--signal); }
.bar-track { block-size: 6px; background: var(--bar-track); border-radius: 1px; overflow: hidden; }
.bar-fill { block-size: 100%; background: var(--bar-neutral); transition: width 160ms ease; }
.bar-item.winner .bar-fill { background: var(--signal); }
.bar-meta { display: flex; justify-content: space-between; gap: 12px; margin-block-start: 4px; font-size: 0.8rem; color: var(--text-dim); font-variant-numeric: tabular-nums; }

/* Open Left-Rule Callouts (zero boxed banners) */
.guidance-callout {
  margin-block-start: 18px;
  padding: 2px 0 2px 14px;
  border-inline-start: 2px solid var(--signal);
  font-size: 0.875rem;
  color: var(--text-muted);
  line-height: 1.55;
}
.guidance-callout strong { color: var(--text); }
.guidance-callout a { font-weight: 600; }

.cache-badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  align-items: center;
  padding: 4px 0 4px 14px;
  border-inline-start: 2px solid var(--border-strong);
  font-size: 0.85rem;
  color: var(--text-muted);
  margin-block-end: 16px;
}
.cache-badge-row.is-warn { border-inline-start-color: var(--warn); color: var(--warn); }
.cache-badge-row.is-ok { border-inline-start-color: var(--signal); color: var(--signal); }

.gate-lock-bar {
  margin-block-start: 18px;
  padding: 4px 0 4px 16px;
  border-inline-start: 3px solid var(--warn);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: safe center;
  gap: 12px 24px;
}
.gate-lock-bar h3 { margin: 0 0 3px; font-size: 0.96rem; color: var(--text); }
.gate-lock-bar p { margin: 0; font-size: 0.86rem; color: var(--text-muted); max-inline-size: 58ch; }

/* Open Pareto Frontier Chart */
.pareto-card {
  padding-block-start: 16px;
  border-block-start: 1.5px solid var(--rule-ink);
}
.pareto-toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px 24px;
  margin-block-end: 14px;
  padding-block-end: 10px;
  border-block-end: 1px solid var(--border);
}
.pareto-group { display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; }
.pareto-svg-wrap { inline-size: 100%; overflow-x: auto; overflow-y: hidden; }
.pareto-svg-wrap svg { inline-size: 100%; min-inline-size: 560px; block-size: auto; display: block; }
.pareto-svg-wrap .grid-line { stroke: var(--border); stroke-width: 1; }
.pareto-svg-wrap .axis-text { fill: var(--text-dim); font-family: var(--mono); font-size: 11px; }
.pareto-svg-wrap .axis-title { fill: var(--text-muted); font-family: var(--font); font-size: 11px; font-weight: 600; }
.pareto-svg-wrap .frontier-line { fill: none; stroke: var(--signal); stroke-width: 2; stroke-dasharray: 5 4; opacity: 0.9; }
.pareto-svg-wrap .dot-label { fill: var(--text); font-family: var(--font); font-size: 11px; font-weight: 600; pointer-events: none; }
.pareto-svg-wrap .pareto-node { cursor: pointer; outline: none; }
.pareto-svg-wrap .pareto-dot { fill: var(--bar-neutral); fill-opacity: 0.7; stroke: var(--bg); stroke-width: 1.5; }
.pareto-svg-wrap .pareto-node.is-open .pareto-dot { stroke: var(--text); stroke-width: 1.5; }
.pareto-svg-wrap .pareto-node.is-frontier .pareto-dot { fill: var(--signal); fill-opacity: 0.95; }
.pareto-svg-wrap .pareto-node:hover .pareto-dot,
.pareto-svg-wrap .pareto-node:focus-visible .pareto-dot,
.pareto-svg-wrap .pareto-node.is-active .pareto-dot { fill-opacity: 1; stroke: var(--text); stroke-width: 2.5; }
.pareto-legend { display: flex; flex-wrap: wrap; gap: 8px 18px; margin-block-start: 10px; font-size: 0.8rem; color: var(--text-dim); }
.pareto-legend-item { display: inline-flex; align-items: center; gap: 6px; }
.legend-swatch { inline-size: 9px; block-size: 9px; border-radius: 50%; background: var(--bar-neutral); display: inline-block; }
.legend-swatch.frontier { background: var(--signal); }
.legend-swatch.open { background: transparent; border: 1.5px solid var(--text); }
.pareto-readout {
  margin-block-start: 14px;
  padding-block-start: 12px;
  border-block-start: 1px solid var(--border);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px 20px;
  font-size: 0.9rem;
  color: var(--text-muted);
}
.pareto-readout strong { color: var(--text); }

/* Single-Row Scrollable Tabs & Toolbar */
.table-toolbar { display: flex; flex-direction: column; gap: 12px; margin-block-end: 14px; }
.filter-tabs-row { display: flex; align-items: center; border-block-end: 1px solid var(--border); min-inline-size: 0; max-inline-size: 100%; }
.filter-tabs {
  display: flex;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  scroll-snap-type: inline proximity;
  gap: 18px;
  min-inline-size: 0;
  max-inline-size: 100%;
}
.filter-tabs::-webkit-scrollbar { display: none; }
.tab-btn {
  flex: none;
  scroll-snap-align: start;
  position: relative;
  padding: 10px 2px;
  border: none;
  font-size: 0.92rem;
  font-weight: 500;
  font-family: var(--font);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  white-space: nowrap;
}
.tab-btn:hover { color: var(--text); }
.tab-btn.active { color: var(--text); font-weight: 680; }
.tab-btn.active::after {
  content: "";
  position: absolute;
  inset: auto 0 0;
  border-block-end: 2px solid var(--rule-ink);
}
.toolbar-controls { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; }
.toolbar-selects { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.toolbar-select { inline-size: auto; min-inline-size: 148px; min-block-size: 36px; padding: 6px 10px; font-size: 0.85rem; }
.search-box { max-inline-size: 270px; inline-size: 100%; min-block-size: 36px; padding: 6px 11px; font-size: 0.85rem; margin-block-end: 0; }

/* Open Editorial Data Tables (zero outer box) */
.table-wrap {
  inline-size: 100%;
  max-inline-size: 100%;
  min-inline-size: 0;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-gutter: stable;
  background: transparent;
  border: none;
  border-block-start: 1.5px solid var(--rule-ink);
  border-block-end: 1px solid var(--border);
  border-radius: 0;
}
.table-wrap-sticky { max-block-size: min(680px, 78vh); overflow: auto; }
.table-wrap-sticky table { border-collapse: separate; border-spacing: 0; }
table { inline-size: 100%; border-collapse: collapse; font-size: 0.9rem; }
th, td { padding: 10px 10px; text-align: left; border-block-end: 1px solid var(--border); white-space: nowrap; }
th { background: var(--bg); color: var(--text); font-size: 0.78rem; font-weight: 660; user-select: none; border-block-end: 1px solid var(--rule-ink); }
tbody th[scope="row"] { background: var(--bg); color: var(--text); font-weight: 500; }
th:has(> .th-sort-btn) { padding: 0; }
.th-sort-btn {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  inline-size: 100%;
  min-block-size: 40px;
  padding: 9px 8px;
  background: transparent;
  border: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  white-space: nowrap;
}
.th-sort-btn:hover { color: var(--link); }
.th-sort-btn:focus-visible { outline-offset: -2px; }
.sort-glyph { display: inline-block; font-size: 0.65rem; min-inline-size: 0.72rem; text-align: center; color: var(--text-dim); }
th[aria-sort="ascending"] .sort-glyph::after { content: "▲"; color: var(--text); }
th[aria-sort="descending"] .sort-glyph::after { content: "▼"; color: var(--text); }
tr:last-child td, tr:last-child th[scope="row"] { border-block-end: none; }
tbody tr:hover td, tbody tr:hover th[scope="row"] { background: var(--surface-hover); }
.table-wrap-sticky thead th { position: sticky; inset-block-start: 0; z-index: 3; background: var(--bg); }
.table-wrap-sticky .sticky-col {
  position: sticky;
  inset-inline-start: 0;
  z-index: 2;
  background: var(--bg);
  min-inline-size: 165px;
  max-inline-size: 230px;
  white-space: normal;
}
.table-wrap-sticky thead .sticky-col { z-index: 4; background: var(--bg); }
.table-wrap-sticky tbody tr:hover .sticky-col { background: var(--surface-hover); }
.cmp-check-cell { inline-size: 32px; min-inline-size: 32px; padding-inline: 6px 4px; text-align: center; }
.cmp-check-cell input[type="checkbox"] { inline-size: 15px; block-size: 15px; accent-color: var(--signal); cursor: pointer; vertical-align: middle; }
.model-cell-title { font-weight: 640; color: var(--text); display: block; }
.model-cell-title:hover { color: var(--link); }
.model-cell-sub { font-size: 0.78rem; color: var(--text-dim); display: block; margin-block-start: 1px; font-weight: 400; }
.right { text-align: right; }

/* Floating Compare Basket Tray (opaque raised overlay) */
.compare-tray {
  position: fixed;
  inset-block-end: 24px;
  inset-inline: 16px;
  max-inline-size: 860px;
  margin-inline: auto;
  z-index: 60;
  background: var(--surface-raised);
  border: 1px solid var(--border-strong);
  border-inline-start: 3px solid var(--signal);
  border-radius: var(--radius);
  padding: 10px 16px;
  box-shadow: 0 12px 32px rgba(23, 23, 21, 0.14);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
}
.compare-tray[hidden] { display: none !important; }
.compare-tray-chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.tray-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  border-radius: 3px;
  background: var(--bg-elevated);
  font-size: 0.8125rem;
  color: var(--text);
  font-weight: 550;
}
.tray-chip button { background: transparent; border: none; color: var(--text-dim); cursor: pointer; padding: 0 2px; font-size: 0.95rem; line-height: 1; }
.tray-chip button:hover { color: var(--text); }

/* Light Editorial Code Blocks */
.code-block {
  color-scheme: light;
  position: relative;
  background: var(--bg-elevated);
  border: none;
  border-inline-start: 2px solid var(--border-strong);
  border-radius: 0;
  overflow: hidden;
}
.code-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 14px;
  background: transparent;
  border-block-end: 1px solid var(--border);
  font-size: 0.78rem;
  color: var(--text-muted);
  font-family: var(--mono);
}
.code-block pre {
  margin: 0;
  padding: 14px 16px;
  overflow-x: auto;
  font-size: 0.83rem;
  line-height: 1.55;
  color: var(--text);
}
.copy-btn {
  background: transparent;
  border: 1px solid var(--border-strong);
  color: var(--text);
  border-radius: 3px;
  padding: 3px 9px;
  font-size: 0.75rem;
  cursor: pointer;
  font-family: var(--font);
}
.copy-btn:hover { border-color: var(--rule-ink); }

/* Open Offer Band (no boxed wrapper) */
.offer-sheet {
  border-block-start: 1.5px solid var(--rule-ink);
  border-block-end: 1px solid var(--border);
  padding-block: 26px;
  display: flex;
  flex-wrap: wrap;
  align-items: safe center;
  justify-content: space-between;
  gap: 20px 36px;
}
.offer-sheet > div { min-inline-size: 0; max-inline-size: 100%; }
.offer-sheet h3 { font-size: 1.25rem; margin: 0 0 6px; color: var(--text); letter-spacing: -0.025em; }
.offer-sheet p { margin: 0; color: var(--text-muted); font-size: 0.94rem; max-inline-size: 56ch; }
.offer-actions { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; flex-shrink: 1; min-inline-size: 0; max-inline-size: 100%; }
.offer-btns { display: flex; flex-wrap: wrap; gap: 8px; }
.offer-terms { font-size: 0.8125rem; color: var(--text-dim); margin: 0; overflow-wrap: anywhere; max-inline-size: 100%; }

/* Open Log Auditor Workbench (/pro-kit/) */
.auditor-workbench {
  border-block-start: 1.5px solid var(--rule-ink);
  padding-block: 24px 12px;
  margin-block: 24px;
}
.auditor-controls { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-block: 12px 10px; }
.auditor-file-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 13px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: transparent;
  color: var(--text);
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}
.auditor-file-label:hover { background: var(--bg-elevated); border-color: var(--rule-ink); }
.auditor-file-label input[type="file"] { display: none; }

/* Open GPU Partner Ledger */
.gpu-card {
  border-block-start: 1.5px solid var(--rule-ink);
  padding-block: 16px 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.gpu-card-title { color: var(--text); font-size: 1rem; font-weight: 680; }
.gpu-card-meta { font-size: 0.78rem; color: var(--text-dim); }
.gpu-card p { margin: 0 0 8px; font-size: 0.89rem; color: var(--text-muted); flex: 1; }

.ad-slot { margin-block: 24px; min-block-size: 40px; display: flex; align-items: center; justify-content: center; color: var(--text-dim); font-size: 0.8125rem; }

/* Model ID Bar, Benchmark Profile & Stacked VRAM Meter */
.model-id-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin-block: 10px 16px; }
.model-id-bar code { font-size: 0.83rem; padding: 3px 8px; border-radius: 3px; background: var(--bg-elevated); color: var(--text); }
.bench-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 36px;
  padding-block: 18px 8px;
  border-block-start: 1.5px solid var(--rule-ink);
}
.bench-row { display: flex; flex-direction: column; gap: 5px; }
.bench-row-top { display: flex; justify-content: space-between; align-items: baseline; font-size: 0.875rem; }
.bench-row-label { color: var(--text-muted); font-weight: 500; }
.bench-row-val { font-family: var(--mono); font-weight: 660; color: var(--text); font-variant-numeric: tabular-nums; }
.bench-track { block-size: 6px; background: var(--bar-track); border-radius: 1px; overflow: hidden; }
.bench-fill { block-size: 100%; background: var(--signal); }

.vram-stack-wrap { block-size: 12px; background: var(--bar-track); border-radius: 2px; overflow: hidden; display: flex; margin-block: 12px 8px; }
.vram-seg-weights { background: var(--text); block-size: 100%; transition: width 160ms ease; }
.vram-seg-kv { background: var(--signal); block-size: 100%; transition: width 160ms ease; }
.vram-seg-runtime { background: var(--bar-neutral); block-size: 100%; transition: width 160ms ease; }
.vram-stack-wrap.is-warn .vram-seg-weights,
.vram-stack-wrap.is-warn .vram-seg-kv { background: var(--warn); }
.vram-legend { display: flex; flex-wrap: wrap; gap: 8px 18px; font-size: 0.8rem; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.vram-dot { inline-size: 8px; block-size: 8px; border-radius: 1px; display: inline-block; margin-inline-end: 5px; vertical-align: middle; }
.vram-dot.weights { background: var(--text); }
.vram-dot.kv { background: var(--signal); }
.vram-dot.runtime { background: var(--bar-neutral); }

/* FAQ */
.faq-list { border-block-start: 1.5px solid var(--rule-ink); }
details.faq-item { border-block-end: 1px solid var(--border); padding-block: 16px; }
details.faq-item summary {
  cursor: pointer;
  font-weight: 620;
  color: var(--text);
  font-size: 1rem;
  list-style: none;
  display: flex;
  justify-content: space-between;
  gap: 16px;
}
details.faq-item summary::-webkit-details-marker { display: none; }
details.faq-item summary::after { content: "+"; color: var(--text-dim); font-weight: 400; font-size: 1.2rem; line-height: 1; }
details.faq-item[open] summary::after { content: "−"; }
details.faq-item p { margin: 10px 0 0; color: var(--text-muted); font-size: 0.9375rem; line-height: 1.65; max-inline-size: 65ch; }

/* Comparison & directory links */
.link-chip-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0 28px;
  border-block-start: 1.5px solid var(--rule-ink);
}
.link-chip {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding-block: 13px;
  border-block-end: 1px solid var(--border);
  color: var(--text);
  font-size: 0.9rem;
  font-weight: 500;
  text-decoration: none;
  min-inline-size: 0;
}
.link-chip:hover { color: var(--link); text-decoration: none; }
.link-chip span.sub { font-size: 0.8rem; color: var(--text-dim); font-family: var(--mono); font-variant-numeric: tabular-nums; white-space: nowrap; }

/* Prose pages */
.prose { max-inline-size: 920px; }
.prose h2 { margin-block-start: 40px; }
.prose p, .prose li { color: var(--text-muted); font-size: 0.96875rem; line-height: 1.7; text-wrap: pretty; max-inline-size: 66ch; }
.prose ul { padding-inline-start: 20px; }
.prose li { margin-block-end: 8px; }
.prose strong { color: var(--text); }
.prose code { font-size: 0.86em; background: var(--bg-elevated); padding: 1px 5px; border-radius: 3px; color: var(--text); }
.prose .code-block code { background: transparent; padding: 0; color: inherit; }
.prose .table-wrap td, .prose .table-wrap th { white-space: normal; }
.prose .table-wrap td:first-child { width: 42%; min-inline-size: 200px; }

/* Footer */
.site-footer { border-block-start: 1px solid var(--border); background: var(--bg-elevated); padding-block: 42px 32px; margin-block-start: auto; }
.footer-grid { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 32px; margin-block-end: 28px; }
.footer-col h4 { font-size: 0.8125rem; font-weight: 660; color: var(--text); margin: 0 0 12px; }
.footer-col ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
.footer-col a { color: var(--text-muted); font-size: 0.875rem; }
.footer-col a:hover { color: var(--text); }
.footer-bottom {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding-block-start: 20px;
  border-block-start: 1px solid var(--border);
  font-size: 0.8125rem;
  color: var(--text-dim);
}

/* Toast */
.toast {
  position: fixed;
  inset-block-end: 20px;
  inset-inline-end: 20px;
  z-index: 99;
  background: var(--accent);
  color: var(--accent-fg);
  font-weight: 600;
  font-size: 0.875rem;
  padding: 10px 16px;
  border-radius: var(--radius-sm);
  opacity: 0;
  transform: translateY(8px);
  pointer-events: none;
  transition: opacity 150ms ease, transform 150ms ease;
}
.toast.show { opacity: 1; transform: translateY(0); }

/* Responsive */
@media (max-width: 960px) {
  .calc-shell { grid-template-columns: 1fr; gap: 28px; }
  .calc-controls { border-inline-end: none; border-block-end: 1px solid var(--border); padding: 0 0 24px 0; }
  .grid-3, .link-chip-grid, .index-ledger, .track-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .shortlist-card { grid-template-columns: 1fr; gap: 4px; }
  .shortlist-rate { text-align: left; }
  .shortlist-id { display: block; margin-inline-start: 0; margin-block-start: 2px; }
  .footer-grid { grid-template-columns: 1fr 1fr; }
}

@media (max-width: 680px) {
  .container { padding-inline: 18px; }
  .hero { padding-block: 32px 12px; }
  .nav-links {
    display: none;
    position: absolute;
    inset-block-start: 62px;
    inset-inline: 0;
    background: var(--surface-raised);
    border-block-end: 1px solid var(--border);
    flex-direction: column;
    padding: 12px 18px 16px;
    align-items: stretch;
  }
  .nav-links.open { display: flex; }
  .nav-links a.nav-cta { margin-inline-start: 0; text-align: center; }
  .menu-toggle { display: inline-flex; }
  .quick-jump-btn kbd { display: none; }
  .quick-jump-btn { font-size: 0.8rem; }
  .grid-2, .grid-3, .grid-4, .link-chip-grid, .index-ledger, .track-grid, .bench-list { grid-template-columns: 1fr; }
  .index-row, .index-row:nth-child(even) { padding-inline: 0; border-inline-start: none; }
  .offer-actions { inline-size: 100%; }
  .footer-grid { grid-template-columns: 1fr; }
  .search-box { max-inline-size: none; }
  .toolbar-controls { flex-direction: column; align-items: stretch; }
  .toolbar-selects { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .toolbar-select { min-inline-size: 0; inline-size: 100%; }
  .table-wrap-sticky .sticky-col { max-inline-size: 146px; min-inline-size: 126px; white-space: normal; }
  .compare-tray { inset-inline: 10px; inset-block-end: 10px; padding: 10px 12px; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

@media (forced-colors: active) {
  dialog.tm-dialog, .compare-tray, .btn, .auditor-file-label { border: 1px solid CanvasText; }
  .bar-fill, .bench-fill, .vram-seg-kv { background: Highlight; }
  .vram-seg-weights { background: CanvasText; }
  .tab-btn.active::after { border-block-end-color: Highlight; }
}
`;
