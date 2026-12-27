export const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <rect width="32" height="32" rx="6" fill="#161615"/>
  <path d="M8 10h16M16 10v13" stroke="#F6F5F1" stroke-width="2.75" stroke-linecap="square"/>
  <path d="M11 23h10" stroke="#F6F5F1" stroke-width="2" stroke-linecap="square"/>
</svg>`;

export const SITE_CSS = `
:root {
  color-scheme: light;
  --bg: #F6F5F1;
  --bg-elevated: #EFECE6;
  --surface: #FFFFFF;
  --surface-hover: #FAF9F6;
  --border: #DCD8CF;
  --border-strong: #8E8A80;
  --text: #161615;
  --text-muted: #52504C;
  --text-dim: #696660;
  --accent: #161615;
  --accent-fg: #FAF9F6;
  --accent-hover: #2C2B29;
  --link: #164E3F;
  --link-hover: #0C352A;
  --signal: #0F6E52;
  --signal-soft: #E6F2EE;
  --signal-border: #9BC7B9;
  --warn: #8F4F0A;
  --warn-soft: #F6EFE4;
  --warn-border: #DEC09A;
  --bar-neutral: #6B675E;
  --bar-track: #E6E2DA;
  --code-bg: #151514;
  --code-head: #1E1E1C;
  --code-text: #ECEAE4;
  --code-border: #2C2B28;
  --shadow-sheet: 0 1px 2px rgba(22, 22, 21, 0.04), 0 8px 24px rgba(22, 22, 21, 0.03);
  --radius: 8px;
  --radius-sm: 6px;
  --max-w: 1160px;
  --font: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
}

@media (prefers-color-scheme: dark) {
  html:not([data-theme="light"]) {
    color-scheme: dark;
    --bg: #111110;
    --bg-elevated: #181816;
    --surface: #1D1D1B;
    --surface-hover: #242421;
    --border: #2C2B28;
    --border-strong: #6E6B64;
    --text: #EDEDEA;
    --text-muted: #A8A59E;
    --text-dim: #8C8981;
    --accent: #EDEDEA;
    --accent-fg: #111110;
    --accent-hover: #FFFFFF;
    --link: #7CC9AE;
    --link-hover: #A8DFCB;
    --signal: #5AC29E;
    --signal-soft: rgba(90, 194, 158, 0.12);
    --signal-border: rgba(90, 194, 158, 0.36);
    --warn: #E0A358;
    --warn-soft: rgba(224, 163, 88, 0.12);
    --warn-border: rgba(224, 163, 88, 0.35);
    --bar-neutral: #7A766D;
    --bar-track: #2A2926;
    --code-bg: #0D0D0C;
    --code-head: #181816;
    --code-text: #ECEAE4;
    --code-border: #2C2B28;
    --shadow-sheet: 0 1px 2px rgba(0, 0, 0, 0.38);
  }
}

html[data-theme="dark"] {
  color-scheme: dark;
  --bg: #111110;
  --bg-elevated: #181816;
  --surface: #1D1D1B;
  --surface-hover: #242421;
  --border: #2C2B28;
  --border-strong: #6E6B64;
  --text: #EDEDEA;
  --text-muted: #A8A59E;
  --text-dim: #8C8981;
  --accent: #EDEDEA;
  --accent-fg: #111110;
  --accent-hover: #FFFFFF;
  --link: #7CC9AE;
  --link-hover: #A8DFCB;
  --signal: #5AC29E;
  --signal-soft: rgba(90, 194, 158, 0.12);
  --signal-border: rgba(90, 194, 158, 0.36);
  --warn: #E0A358;
  --warn-soft: rgba(224, 163, 88, 0.12);
  --warn-border: rgba(224, 163, 88, 0.35);
  --bar-neutral: #7A766D;
  --bar-track: #2A2926;
  --code-bg: #0D0D0C;
  --code-head: #181816;
  --code-text: #ECEAE4;
  --code-border: #2C2B28;
  --shadow-sheet: 0 1px 2px rgba(0, 0, 0, 0.38);
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 80px; }
html.theme-switching *, html.theme-switching *::before, html.theme-switching *::after {
  transition-duration: 0s !important;
}
section[id] { scroll-margin-top: 80px; }
body {
  margin: 0;
  font-family: var(--font);
  background: var(--bg);
  color: var(--text);
  font-size: 16px;
  line-height: 1.6;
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

.container { inline-size: 100%; max-inline-size: var(--max-w); min-inline-size: 0; margin-inline: auto; padding-inline: 24px; }
main { flex: 1 0 auto; min-inline-size: 0; max-inline-size: 100%; padding-block-end: 96px; }

/* Focus visibility */
:focus-visible {
  outline: 2px solid var(--text);
  outline-offset: 2px;
}

/* Header */
.site-header {
  position: sticky; inset-block-start: 0; z-index: 50;
  background: var(--bg);
  border-block-end: 1px solid var(--border);
}
.header-inner {
  display: flex; align-items: safe center; justify-content: space-between;
  block-size: 64px; gap: 16px;
}
.brand {
  color: var(--text);
  font-weight: 750;
  font-size: 1.0625rem;
  letter-spacing: -0.03em;
  text-decoration: none;
  flex-shrink: 0;
}
.brand:hover { color: var(--text); text-decoration: none; opacity: 0.78; }

.quick-jump-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text-muted);
  font-size: 0.8125rem;
  font-family: var(--font);
  cursor: pointer;
  margin-inline-end: auto;
  white-space: nowrap;
}
.quick-jump-btn:hover { color: var(--text); border-color: var(--text); }
.quick-jump-btn kbd {
  font-family: var(--mono);
  font-size: 0.7rem;
  padding: 1px 5px;
  border-radius: 3px;
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  color: var(--text-dim);
}

/* Native Dialogs (Modern Web Guidance) */
dialog:modal {
  overscroll-behavior: contain;
}
dialog::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  background: rgba(15, 15, 14, 0.52);
}
dialog.tm-dialog {
  inline-size: min(640px, calc(100vw - 24px));
  max-block-size: min(84vh, 720px);
  padding: 0;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.28);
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
  padding: 14px 16px;
  border-block-end: 1px solid var(--border);
  background: var(--bg-elevated);
}
.tm-dialog-body {
  padding: 16px;
  overflow-y: auto;
}
.tm-dialog-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 16px;
  border-block-start: 1px solid var(--border);
  font-size: 0.78rem;
  color: var(--text-dim);
  background: var(--bg-elevated);
}
.qj-input {
  flex: 1 1 auto;
  min-inline-size: 0;
  border: none !important;
  background: transparent !important;
  padding: 6px 4px !important;
  font-size: 0.95rem !important;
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
.qj-empty {
  padding: 20px 12px;
  font-size: 0.875rem;
  color: var(--text-dim);
  margin: 0;
}
.tm-gate-summary {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--text-muted);
  line-height: 1.55;
}
.tm-gate-summary strong { color: var(--text); }
.tm-gate-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-block-start: 12px;
}
.tm-gate-note {
  margin: 12px 0 0;
  font-size: 0.8125rem;
  color: var(--text-dim);
  line-height: 1.5;
}

/* Guided 3-step workflow bar & contextual guidance */
.workflow-stepper {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  margin-block-end: 20px;
  overflow: hidden;
}
.workflow-step {
  padding: 12px 16px;
  border-inline-end: 1px solid var(--border);
  font-size: 0.875rem;
  color: var(--text-muted);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.workflow-step:last-child { border-inline-end: none; }
.workflow-step strong { color: var(--text); font-size: 0.875rem; }
.workflow-step span { font-size: 0.8rem; color: var(--text-dim); }

.guidance-callout {
  margin-block-start: 16px;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  border-inline-start: 3px solid var(--signal);
  background: var(--bg-elevated);
  font-size: 0.875rem;
  color: var(--text-muted);
  line-height: 1.5;
}
.guidance-callout strong { color: var(--text); }
.guidance-callout a { font-weight: 600; }

/* Opinionated defaults shortlist (/models/) */
.shortlist-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-block: 16px 32px;
}
.shortlist-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  box-shadow: var(--shadow-sheet);
}
.shortlist-role {
  font-size: 0.78rem;
  font-weight: 650;
  color: var(--signal);
}
.shortlist-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--text);
}
.shortlist-id {
  font-family: var(--mono);
  font-size: 0.78rem;
  color: var(--text-dim);
  overflow-wrap: anywhere;
}
.shortlist-rate {
  font-family: var(--mono);
  font-size: 0.84rem;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
.shortlist-note {
  margin: 2px 0 0;
  font-size: 0.875rem;
  color: var(--text-muted);
  line-height: 1.5;
}

/* Browser 20-row Log Auditor Workbench (/pro-kit/) */
.auditor-workbench {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px 24px;
  margin-block: 24px;
  box-shadow: var(--shadow-sheet);
}
.auditor-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-block: 12px 10px;
}
.auditor-file-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-elevated);
  color: var(--text);
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
}
.auditor-file-label:hover { border-color: var(--text); }
.auditor-file-label input[type="file"] { display: none; }
.gate-lock-bar {
  margin-block-start: 14px;
  padding: 16px 18px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--warn-border);
  border-inline-start: 3px solid var(--warn);
  background: var(--warn-soft);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: safe center;
  gap: 12px 20px;
}
.gate-lock-bar h3 { margin: 0 0 4px; font-size: 0.98rem; color: var(--text); }
.gate-lock-bar p { margin: 0; font-size: 0.86rem; color: var(--text-muted); max-inline-size: 56ch; }
.track-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-block: 16px 32px;
}
.track-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 18px 20px;
  box-shadow: var(--shadow-sheet);
}
.track-card h2 { font-size: 1rem; margin: 0 0 6px; }
.track-card p { font-size: 0.875rem; color: var(--text-muted); margin: 0 0 10px; }
.track-card ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; font-size: 0.875rem; }

.nav-links { display: flex; align-items: safe center; gap: 4px; }
.nav-links a {
  color: var(--text-muted);
  font-size: 0.9375rem;
  font-weight: 500;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  transition: opacity 120ms ease;
  text-decoration: none;
  white-space: nowrap;
}
.nav-links a:hover { color: var(--text); background: var(--bg-elevated); text-decoration: none; }
.nav-links a.active { color: var(--text); font-weight: 650; }
.nav-links a.nav-cta {
  background: var(--accent);
  color: var(--accent-fg);
  font-weight: 600;
  margin-inline-start: 8px;
  padding: 8px 14px;
}
.nav-links a.nav-cta:hover {
  background: var(--accent-hover);
  color: var(--accent-fg);
  text-decoration: none;
}
.theme-btn {
  background: transparent;
  border: 1px solid var(--border-strong);
  color: var(--text-muted);
  border-radius: var(--radius-sm);
  padding: 6px 10px;
  font-size: 0.8125rem;
  font-weight: 500;
  font-family: var(--font);
  cursor: pointer;
  margin-inline-start: 8px;
  transition: color 120ms ease, border-color 120ms ease, transform 120ms ease;
  white-space: nowrap;
}
.theme-btn:hover { color: var(--text); border-color: var(--text); }
.theme-btn:active { transform: scale(0.97); }
.menu-toggle {
  display: none;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  color: var(--text);
  border-radius: var(--radius-sm);
  padding: 8px 12px;
  font-size: 0.875rem;
  font-weight: 600;
  font-family: var(--font);
  cursor: pointer;
}

/* Breadcrumbs */
.breadcrumbs {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  font-size: 0.875rem; color: var(--text-dim); margin-block: 24px 16px;
}
.breadcrumbs a { color: var(--text-muted); }
.breadcrumbs span.sep { color: var(--border-strong); }

/* Headings & Hero */
.hero { padding-block: 48px 24px; }
h1 {
  font-size: clamp(2rem, 3.8vw, 2.875rem);
  line-height: 1.08;
  letter-spacing: -0.03em;
  margin: 0 0 12px;
  font-weight: 750;
  text-wrap: balance;
  max-inline-size: 24ch;
}
.prose h1, .container > h1 { max-inline-size: 30ch; }
h2 {
  font-size: clamp(1.375rem, 2.2vw, 1.625rem);
  line-height: 1.2;
  letter-spacing: -0.025em;
  margin: 0 0 8px;
  font-weight: 700;
  text-wrap: balance;
}
h3 { font-size: 1.0625rem; line-height: 1.3; margin: 0 0 8px; font-weight: 650; }
.hero-sub {
  font-size: 1.0625rem;
  color: var(--text-muted);
  max-inline-size: 64ch;
  margin: 0 0 24px;
  text-wrap: pretty;
}
.meta-line {
  font-size: 0.9375rem;
  color: var(--text-muted);
  margin: 0 0 8px;
}

/* Summary Strip (replaces 4-box KPI grid) */
.ledger-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: safe center;
  justify-content: space-between;
  gap: 16px 32px;
  padding-block: 16px;
  margin-block-start: 24px;
  border-block: 1px solid var(--border);
  font-size: 0.9375rem;
}
.ledger-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.ledger-metrics strong { color: var(--text); font-weight: 650; }
.inline-note {
  display: flex;
  flex-wrap: wrap;
  align-items: safe center;
  justify-content: space-between;
  gap: 12px 24px;
  padding-block: 16px;
  border-block-end: 1px solid var(--border);
  font-size: 0.9375rem;
  color: var(--text-muted);
}
.inline-note-actions { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; }
.inline-note-actions a { font-weight: 600; white-space: nowrap; }

/* Stats strip (for detail pages) */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  margin-block: 24px;
  overflow: hidden;
  box-shadow: var(--shadow-sheet);
}
.stat-card {
  padding: 16px 20px;
  border-inline-end: 1px solid var(--border);
}
.stat-card:last-child { border-inline-end: none; }
.stat-label { font-size: 0.8125rem; color: var(--text-dim); font-weight: 500; }
.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text);
  margin-block-start: 4px;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}
.stat-sub { font-size: 0.8125rem; color: var(--text-muted); margin-block-start: 2px; }

/* Sections & Surfaces */
.section { margin-block-start: 56px; min-inline-size: 0; }
.section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-block-end: 20px;
}
.section-desc { color: var(--text-muted); font-size: 0.9375rem; margin: 0; max-inline-size: 62ch; }
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 24px;
  min-inline-size: 0;
  box-shadow: var(--shadow-sheet);
}
.card-hover { transition: border-color 140ms ease, background 140ms ease, transform 120ms ease; }
.card-hover:hover { border-color: var(--border-strong); background: var(--surface-hover); text-decoration: none; }
.card-hover:active { transform: scale(0.995); }

.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }

/* Editorial 2-column hairline index (calculators mid-page scale shift) */
.index-ledger {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-block-start: 1px solid var(--border);
}
.index-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 20px 24px 20px 0;
  border-block-end: 1px solid var(--border);
  color: inherit;
  text-decoration: none;
  transition: background 120ms ease;
}
.index-row:nth-child(even) {
  padding-inline-start: 24px;
  padding-inline-end: 0;
  border-inline-start: 1px solid var(--border);
}
.index-row:hover { background: var(--surface-hover); text-decoration: none; }
.index-row-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.index-row-title { font-size: 1rem; font-weight: 650; color: var(--text); }
.index-row:hover .index-row-title { color: var(--link); }
.index-row-meta { font-size: 0.8125rem; color: var(--text-dim); white-space: nowrap; }
.index-row-desc { font-size: 0.9375rem; color: var(--text-muted); margin: 0; line-height: 1.5; }

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: var(--radius-sm);
  font-size: 0.9375rem;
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
.btn-amber { background: var(--surface); border-color: var(--border-strong); color: var(--text); }
.btn-amber:hover { border-color: var(--text); background: var(--bg-elevated); color: var(--text); }
.btn-secondary { background: transparent; border-color: var(--border-strong); color: var(--text); }
.btn-secondary:hover { background: var(--bg-elevated); border-color: var(--text); color: var(--text); }
.btn-sm { padding: 8px 14px; font-size: 0.875rem; }
.btn-xs { padding: 5px 10px; font-size: 0.78rem; border-radius: 5px; }

/* Subtle Tags (restrained, monochrome) */
.badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  color: var(--text-muted);
}
.badge-signal {
  border-color: var(--signal-border);
  background: var(--signal-soft);
  color: var(--signal);
}

/* Interactive Calculators */
.calc-shell {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
  min-inline-size: 0;
}
.calc-shell > * { min-inline-size: 0; }
.calc-controls {
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px;
}
.control-group { margin-block-end: 16px; }
.control-group:last-child { margin-block-end: 0; }
.control-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text);
  margin-block-end: 8px;
}
.control-value {
  font-family: var(--mono);
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
input[type="range"] {
  inline-size: 100%;
  accent-color: var(--text);
  cursor: pointer;
  block-size: 6px;
}
input[type="text"], input[type="number"], input[type="search"], select {
  inline-size: 100%;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  color: var(--text);
  border-radius: var(--radius-sm);
  padding: 9px 12px;
  font-size: 0.9375rem;
  font-family: var(--font);
  min-block-size: 40px;
}
input[type="text"]:focus, input[type="number"]:focus, input[type="search"]:focus, select:focus {
  border-color: var(--text);
}
.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text);
}
.toggle-row input { inline-size: auto; accent-color: var(--signal); transform: scale(1.1); }

/* Cost bars (clean instrument tracks) */
.calc-summary {
  margin: 0 0 16px;
  font-size: 0.9375rem;
  color: var(--text-muted);
  line-height: 1.5;
  padding-block-end: 12px;
  border-block-end: 1px solid var(--border);
}
.calc-summary strong { color: var(--text); }
.bar-list { display: flex; flex-direction: column; gap: 12px; }
.bar-item {
  padding-block-end: 12px;
  border-block-end: 1px solid var(--border);
}
.bar-item:last-child { padding-block-end: 0; border-block-end: none; }
.bar-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  margin-block-end: 6px;
  font-size: 0.9375rem;
}
.bar-name { font-weight: 600; color: var(--text); display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.bar-name a { color: var(--text); }
.bar-name a:hover { color: var(--link); }
.bar-cost {
  font-family: var(--mono);
  font-weight: 650;
  color: var(--text);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.bar-item.winner .bar-cost { color: var(--signal); }
.bar-track { block-size: 8px; background: var(--bar-track); border-radius: 2px; overflow: hidden; }
.bar-fill { block-size: 100%; border-radius: 2px; background: var(--bar-neutral); transition: width 180ms ease; }
.bar-item.winner .bar-fill { background: var(--signal); }
.bar-meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-block-start: 4px;
  font-size: 0.8125rem;
  color: var(--text-dim);
  font-variant-numeric: tabular-nums;
}

/* Underlined editorial tabs & table toolbar */
.table-toolbar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-block-end: 16px;
}
.filter-tabs-row {
  display: flex;
  align-items: center;
  border-block-end: 1px solid var(--border);
  min-inline-size: 0;
  max-inline-size: 100%;
}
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
  font-size: 0.9375rem;
  font-weight: 500;
  font-family: var(--font);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  white-space: nowrap;
  transition: color 120ms ease;
}
.tab-btn:hover { color: var(--text); }
.tab-btn.active { color: var(--text); font-weight: 650; }
.tab-btn.active::after {
  content: "";
  position: absolute;
  inset: auto 0 0;
  border-block-end: 2px solid var(--text);
}
.toolbar-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
}
.toolbar-selects {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}
.toolbar-select {
  inline-size: auto;
  min-inline-size: 155px;
  min-block-size: 38px;
  padding: 7px 10px;
  font-size: 0.875rem;
}
.search-box { max-inline-size: 280px; inline-size: 100%; min-block-size: 38px; padding: 7px 12px; font-size: 0.875rem; margin-block-end: 0; }

/* Tables */
.table-wrap {
  inline-size: 100%;
  max-inline-size: 100%;
  min-inline-size: 0;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-gutter: stable;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sheet);
}
.table-wrap-sticky {
  max-block-size: min(680px, 78vh);
  overflow: auto;
}
.table-wrap-sticky table {
  border-collapse: separate;
  border-spacing: 0;
}
table { inline-size: 100%; border-collapse: collapse; font-size: 0.9rem; }
th, td {
  padding: 10px 10px;
  text-align: left;
  border-block-end: 1px solid var(--border);
  white-space: nowrap;
}
th {
  background: var(--bg-elevated);
  color: var(--text-muted);
  font-size: 0.78rem;
  font-weight: 600;
  user-select: none;
}
tbody th[scope="row"] {
  background: var(--surface);
  color: var(--text);
  font-weight: 500;
}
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
.th-sort-btn:hover { color: var(--text); }
.th-sort-btn:focus-visible { outline-offset: -2px; }
.sort-glyph {
  display: inline-block;
  font-size: 0.65rem;
  min-inline-size: 0.72rem;
  text-align: center;
  color: var(--text-dim);
}
th[aria-sort="ascending"] .sort-glyph::after { content: "▲"; color: var(--text); }
th[aria-sort="descending"] .sort-glyph::after { content: "▼"; color: var(--text); }
th.sortable { cursor: pointer; }
th.sortable:hover { color: var(--text); }
th.sortable[aria-sort="ascending"]::after { content: " ▲"; font-size: 0.65rem; }
th.sortable[aria-sort="descending"]::after { content: " ▼"; font-size: 0.65rem; }
tr:last-child td, tr:last-child th[scope="row"] { border-block-end: none; }
tbody tr:hover td, tbody tr:hover th[scope="row"] { background: var(--surface-hover); }
.table-wrap-sticky thead th {
  position: sticky;
  inset-block-start: 0;
  z-index: 3;
  background: var(--bg-elevated);
}
.table-wrap-sticky .sticky-col {
  position: sticky;
  inset-inline-start: 0;
  z-index: 2;
  background: var(--surface);
  border-inline-end: 1px solid var(--border);
  min-inline-size: 165px;
  max-inline-size: 220px;
  white-space: normal;
}
.table-wrap-sticky thead .sticky-col {
  z-index: 4;
  background: var(--bg-elevated);
}
.table-wrap-sticky tbody tr:hover .sticky-col {
  background: var(--surface-hover);
}
.cmp-check-cell {
  inline-size: 32px;
  min-inline-size: 32px;
  padding-inline: 8px 4px;
  text-align: center;
}
.cmp-check-cell input[type="checkbox"] {
  inline-size: 16px;
  block-size: 16px;
  accent-color: var(--signal);
  cursor: pointer;
  vertical-align: middle;
}
.model-cell-title { font-weight: 600; color: var(--text); display: block; }
.model-cell-title:hover { color: var(--link); }
.model-cell-sub { font-size: 0.8125rem; color: var(--text-dim); display: block; margin-block-start: 2px; font-weight: 400; }
.right { text-align: right; }

/* Workload Presets, Prompt Counter Drawer & Unit Switcher */
.preset-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-block-end: 14px;
}
.preset-btn {
  padding: 5px 10px;
  font-size: 0.78rem;
  font-weight: 550;
  font-family: var(--font);
  border: 1px solid var(--border-strong);
  border-radius: 5px;
  background: var(--surface);
  color: var(--text-muted);
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
  white-space: nowrap;
}
.preset-btn:hover { color: var(--text); border-color: var(--text); }
.preset-btn.active { background: var(--text); color: var(--bg); border-color: var(--text); }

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
  min-block-size: 88px;
  margin-block: 8px 6px;
  resize: vertical;
  font-family: var(--mono);
  font-size: 0.8125rem;
  line-height: 1.5;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 8px 10px;
}
textarea.prompt-box:focus { border-color: var(--text); }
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

.calc-head-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-block-end: 12px;
}
.unit-seg {
  display: inline-flex;
  border: 1px solid var(--border-strong);
  border-radius: 5px;
  overflow: hidden;
  background: var(--bg-elevated);
}
.unit-btn {
  padding: 5px 10px;
  font-size: 0.78rem;
  font-weight: 550;
  font-family: var(--font);
  border: none;
  border-inline-end: 1px solid var(--border);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  white-space: nowrap;
}
.unit-btn:last-child { border-inline-end: none; }
.unit-btn:hover { color: var(--text); }
.unit-btn.active { background: var(--text); color: var(--bg); }
.util-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

/* Editorial Pareto Value Frontier Chart */
.pareto-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px 24px;
  box-shadow: var(--shadow-sheet);
}
.pareto-toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px 16px;
  margin-block-end: 14px;
  padding-block-end: 12px;
  border-block-end: 1px solid var(--border);
}
.pareto-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.pareto-svg-wrap {
  inline-size: 100%;
  overflow-x: auto;
  overflow-y: hidden;
}
.pareto-svg-wrap svg {
  inline-size: 100%;
  min-inline-size: 560px;
  block-size: auto;
  display: block;
}
.pareto-svg-wrap .grid-line { stroke: var(--border); stroke-width: 1; }
.pareto-svg-wrap .axis-text { fill: var(--text-dim); font-family: var(--mono); font-size: 11px; }
.pareto-svg-wrap .axis-title { fill: var(--text-muted); font-family: var(--font); font-size: 11px; font-weight: 600; }
.pareto-svg-wrap .frontier-line { fill: none; stroke: var(--signal); stroke-width: 2; stroke-dasharray: 5 4; opacity: 0.85; }
.pareto-svg-wrap .dot-label { fill: var(--text); font-family: var(--font); font-size: 11px; font-weight: 600; pointer-events: none; }
.pareto-svg-wrap .pareto-node { cursor: pointer; outline: none; }
.pareto-svg-wrap .pareto-dot { fill: var(--bar-neutral); fill-opacity: 0.72; stroke: var(--surface); stroke-width: 1.5; transition: r 120ms ease, fill-opacity 120ms ease; }
.pareto-svg-wrap .pareto-node.is-open .pareto-dot { stroke: var(--text); stroke-width: 1.5; }
.pareto-svg-wrap .pareto-node.is-frontier .pareto-dot { fill: var(--signal); fill-opacity: 0.95; }
.pareto-svg-wrap .pareto-node:hover .pareto-dot,
.pareto-svg-wrap .pareto-node:focus-visible .pareto-dot,
.pareto-svg-wrap .pareto-node.is-active .pareto-dot {
  fill-opacity: 1;
  stroke: var(--text);
  stroke-width: 2.5;
}
.pareto-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin-block-start: 10px;
  font-size: 0.8rem;
  color: var(--text-dim);
}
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

/* Floating Compare Basket Tray */
.compare-tray {
  position: fixed;
  inset-block-end: 24px;
  inset-inline: 16px;
  max-inline-size: 860px;
  margin-inline: auto;
  z-index: 60;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-inline-start: 3px solid var(--signal);
  border-radius: var(--radius);
  padding: 10px 16px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.16);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
}
.compare-tray[hidden] { display: none !important; }
.compare-tray-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.tray-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  background: var(--bg-elevated);
  font-size: 0.8125rem;
  color: var(--text);
  font-weight: 550;
}
.tray-chip button {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  padding: 0 2px;
  font-size: 0.95rem;
  line-height: 1;
}
.tray-chip button:hover { color: var(--text); }

/* Model ID Bar, Benchmark Profile & Stacked VRAM Bar */
.model-id-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  margin-block: 10px 16px;
}
.model-id-bar code {
  font-size: 0.84rem;
  padding: 4px 8px;
  border-radius: 4px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  color: var(--text);
}
.bench-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 28px;
  padding: 20px 24px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sheet);
}
.bench-row { display: flex; flex-direction: column; gap: 5px; }
.bench-row-top { display: flex; justify-content: space-between; align-items: baseline; font-size: 0.875rem; }
.bench-row-label { color: var(--text-muted); font-weight: 500; }
.bench-row-val { font-family: var(--mono); font-weight: 650; color: var(--text); font-variant-numeric: tabular-nums; }
.bench-track { block-size: 7px; background: var(--bar-track); border-radius: 2px; overflow: hidden; }
.bench-fill { block-size: 100%; background: var(--signal); border-radius: 2px; }

.vram-stack-wrap {
  block-size: 14px;
  background: var(--bar-track);
  border-radius: 3px;
  overflow: hidden;
  display: flex;
  margin-block: 12px 8px;
}
.vram-seg-weights { background: var(--text); block-size: 100%; transition: width 160ms ease; }
.vram-seg-kv { background: var(--signal); block-size: 100%; transition: width 160ms ease; }
.vram-seg-runtime { background: var(--bar-neutral); block-size: 100%; transition: width 160ms ease; }
.vram-stack-wrap.is-warn .vram-seg-weights,
.vram-stack-wrap.is-warn .vram-seg-kv { background: var(--warn); }
.vram-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  font-size: 0.8rem;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.vram-dot { inline-size: 8px; block-size: 8px; border-radius: 2px; display: inline-block; margin-inline-end: 5px; vertical-align: middle; }
.vram-dot.weights { background: var(--text); }
.vram-dot.kv { background: var(--signal); }
.vram-dot.runtime { background: var(--bar-neutral); }

.cache-badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  align-items: center;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  font-size: 0.84rem;
  margin-block-end: 14px;
}
.cache-badge-row.is-warn { border-color: var(--warn-border); background: var(--warn-soft); color: var(--warn); }
.cache-badge-row.is-ok { border-color: var(--signal-border); background: var(--signal-soft); color: var(--signal); }

/* Code Blocks (always crisp dark terminal surface) */
.code-block {
  color-scheme: dark;
  position: relative;
  background: var(--code-bg);
  border: 1px solid var(--code-border);
  border-radius: var(--radius);
  overflow: hidden;
}
.code-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 14px;
  background: var(--code-head);
  border-block-end: 1px solid var(--code-border);
  font-size: 0.8125rem;
  color: #A8A59E;
  font-family: var(--mono);
}
.code-block pre {
  margin: 0;
  padding: 16px;
  overflow-x: auto;
  font-size: 0.84rem;
  line-height: 1.55;
  color: var(--code-text);
}
.copy-btn {
  background: transparent;
  border: 1px solid #4A4843;
  color: #ECEAE4;
  border-radius: 4px;
  padding: 4px 10px;
  font-size: 0.75rem;
  cursor: pointer;
  font-family: var(--font);
}
.copy-btn:hover { border-color: #ECEAE4; }

/* Offer Sheet (replaces purple/green gradient banner) */
.offer-sheet {
  background: var(--surface);
  border: 1px solid var(--border);
  border-inline-start: 3px solid var(--signal);
  border-radius: var(--radius);
  padding: 24px 28px;
  display: flex;
  flex-wrap: wrap;
  align-items: safe center;
  justify-content: space-between;
  gap: 20px 32px;
  box-shadow: var(--shadow-sheet);
}
.offer-sheet > div { min-inline-size: 0; max-inline-size: 100%; }
.offer-sheet h3 { font-size: 1.1875rem; margin: 0 0 6px; color: var(--text); letter-spacing: -0.02em; }
.offer-sheet p { margin: 0; color: var(--text-muted); font-size: 0.9375rem; max-inline-size: 58ch; }
.offer-actions { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; flex-shrink: 1; min-inline-size: 0; max-inline-size: 100%; }
.offer-btns { display: flex; flex-wrap: wrap; gap: 8px; }
.offer-terms { font-size: 0.8125rem; color: var(--text-dim); margin: 0; overflow-wrap: anywhere; max-inline-size: 100%; }

/* GPU Partner Cards */
.gpu-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-shadow: var(--shadow-sheet);
}
.gpu-card-title { color: var(--text); font-size: 1rem; font-weight: 650; }
.gpu-card-meta { font-size: 0.8125rem; color: var(--text-dim); }
.gpu-card p { margin: 0 0 8px; font-size: 0.9rem; color: var(--text-muted); flex: 1; }

.ad-slot {
  margin-block: 24px;
  min-block-size: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px dashed var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-dim);
  font-size: 0.8125rem;
}

/* Result Boxes */
.result-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-block-end: 16px;
}
.result-box {
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 16px;
}
.result-box.highlight {
  border-color: var(--signal-border);
  background: var(--signal-soft);
}
.result-box.warn {
  border-color: var(--warn-border);
  background: var(--warn-soft);
}
.result-k { font-size: 0.8125rem; color: var(--text-muted); font-weight: 500; }
.result-v {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  margin-block-start: 4px;
}
.result-box.highlight .result-v { color: var(--signal); }
.result-box.warn .result-v { color: var(--warn); }
.result-s { font-size: 0.8125rem; color: var(--text-muted); margin-block-start: 4px; }

/* FAQ */
.faq-list { border-block-start: 1px solid var(--border); }
details.faq-item {
  border-block-end: 1px solid var(--border);
  padding-block: 16px;
}
details.faq-item summary {
  cursor: pointer;
  font-weight: 600;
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
  gap: 0 24px;
  border-block-start: 1px solid var(--border);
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
.link-chip span.sub {
  font-size: 0.8125rem;
  color: var(--text-dim);
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Prose pages */
.prose { max-inline-size: 920px; }
.prose h2 { margin-block-start: 36px; }
.prose p, .prose li { color: var(--text-muted); font-size: 0.96875rem; line-height: 1.7; text-wrap: pretty; max-inline-size: 65ch; }
.prose ul { padding-inline-start: 20px; }
.prose li { margin-block-end: 8px; }
.prose strong { color: var(--text); }
.prose code {
  font-size: 0.86em;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  padding: 1px 5px;
  border-radius: 4px;
  color: var(--text);
}
.prose .code-block code { background: transparent; border: none; padding: 0; color: inherit; }
.prose .table-wrap td, .prose .table-wrap th { white-space: normal; }
.prose .table-wrap td:first-child { width: 42%; min-inline-size: 200px; }

/* Footer */
.site-footer {
  border-block-start: 1px solid var(--border);
  background: var(--bg-elevated);
  padding-block: 40px 32px;
  margin-block-start: auto;
}
.footer-grid {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr;
  gap: 32px;
  margin-block-end: 28px;
}
.footer-col h4 {
  font-size: 0.8125rem;
  font-weight: 650;
  color: var(--text);
  margin: 0 0 12px;
}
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
  .calc-shell { grid-template-columns: 1fr; }
  .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .stat-card:nth-child(2) { border-inline-end: none; }
  .stat-card:nth-child(1), .stat-card:nth-child(2) { border-block-end: 1px solid var(--border); }
  .grid-3, .link-chip-grid, .result-grid, .index-ledger, .shortlist-grid, .track-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .workflow-stepper { grid-template-columns: 1fr; }
  .workflow-step { border-inline-end: none; border-block-end: 1px solid var(--border); }
  .workflow-step:last-child { border-block-end: none; }
  .footer-grid { grid-template-columns: 1fr 1fr; }
}

@media (max-width: 680px) {
  .container { padding-inline: 16px; }
  .hero { padding-block: 32px 16px; }
  .nav-links {
    display: none;
    position: absolute;
    inset-block-start: 64px;
    inset-inline: 0;
    background: var(--surface);
    border-block-end: 1px solid var(--border);
    flex-direction: column;
    padding: 12px 16px 16px;
    align-items: stretch;
  }
  .nav-links.open { display: flex; }
  .nav-links a.nav-cta, .theme-btn { margin-inline-start: 0; text-align: center; }
  .menu-toggle { display: inline-flex; }
  .grid-2, .grid-3, .grid-4, .stats-grid, .link-chip-grid, .result-grid, .index-ledger, .shortlist-grid, .track-grid { grid-template-columns: 1fr; }
  .quick-jump-btn kbd { display: none; }
  .quick-jump-btn { padding: 6px 8px; font-size: 0.78rem; }
  .auditor-workbench { padding: 16px; }
  .stat-card { border-inline-end: none; border-block-end: 1px solid var(--border); }
  .stat-card:last-child { border-block-end: none; }
  .index-row, .index-row:nth-child(even) {
    padding-inline: 0;
    border-inline-start: none;
  }
  .offer-sheet { padding: 20px; }
  .offer-actions { inline-size: 100%; }
  .footer-grid { grid-template-columns: 1fr; }
  .search-box { max-inline-size: none; }
  .toolbar-controls { flex-direction: column; align-items: stretch; }
  .toolbar-selects { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .toolbar-select { min-inline-size: 0; inline-size: 100%; }
  .table-wrap-sticky .sticky-col { max-inline-size: 146px; min-inline-size: 126px; white-space: normal; }
  .bench-list { grid-template-columns: 1fr; padding: 16px; }
  .pareto-card { padding: 16px; }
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
  .card, .calc-controls, .offer-sheet, .table-wrap, .stat-card, .gpu-card, .btn, .theme-btn, .pareto-card, .compare-tray, .bench-list, .preset-btn, .unit-seg, .tray-chip {
    border: 1px solid CanvasText;
  }
  .bar-fill, .bench-fill, .vram-seg-kv { background: Highlight; }
  .vram-seg-weights { background: CanvasText; }
  .tab-btn.active::after { border-block-end-color: Highlight; }
}
`;
