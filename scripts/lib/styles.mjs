export const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <rect width="32" height="32" rx="8" fill="#0F172A"/>
  <rect x="1" y="1" width="30" height="30" rx="7" stroke="#6366F1" stroke-opacity="0.55" stroke-width="1.5"/>
  <path d="M7 22V14M13 22V10M19 22V15M25 22V8" stroke="#6366F1" stroke-width="3" stroke-linecap="round"/>
  <circle cx="25" cy="8" r="2.5" fill="#10B981"/>
</svg>`;

export const SITE_CSS = `
:root {
  --bg: #090D16;
  --bg-elevated: #0E1525;
  --surface: #111827;
  --surface-hover: #172033;
  --border: #1E293B;
  --border-bright: #334155;
  --text: #F1F5F9;
  --text-muted: #94A3B8;
  --text-dim: #64748B;
  --accent: #6366F1;
  --accent-hover: #818CF8;
  --accent-soft: rgba(99, 102, 241, 0.14);
  --emerald: #10B981;
  --emerald-soft: rgba(16, 185, 129, 0.14);
  --amber: #F59E0B;
  --amber-soft: rgba(245, 158, 11, 0.14);
  --rose: #F43F5E;
  --rose-soft: rgba(244, 63, 94, 0.14);
  --cyan: #06B6D4;
  --radius: 12px;
  --radius-sm: 8px;
  --max-w: 1220px;
  --font: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; color-scheme: dark; }
body {
  margin: 0;
  font-family: var(--font);
  background: radial-gradient(circle at 20% 0%, rgba(99,102,241,0.11), transparent 38%),
              radial-gradient(circle at 82% 8%, rgba(16,185,129,0.07), transparent 32%),
              var(--bg);
  color: var(--text);
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

a { color: var(--accent-hover); text-decoration: none; }
a:hover { color: #A5B4FC; text-decoration: underline; }
img, svg { display: block; max-width: 100%; }
code, pre, .mono { font-family: var(--mono); }
.num { font-variant-numeric: tabular-nums; }

.container { width: 100%; max-width: var(--max-w); margin: 0 auto; padding: 0 20px; }
main { flex: 1 0 auto; padding-bottom: 64px; }

/* Header */
.site-header {
  position: sticky; top: 0; z-index: 50;
  background: rgba(9, 13, 22, 0.86);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
}
.header-inner {
  display: flex; align-items: center; justify-content: space-between;
  height: 64px; gap: 16px;
}
.brand {
  display: flex; align-items: center; gap: 10px;
  color: var(--text); font-weight: 700; font-size: 1.08rem; letter-spacing: -0.02em;
  text-decoration: none; flex-shrink: 0;
}
.brand:hover { color: #fff; text-decoration: none; }
.brand-dot { color: var(--emerald); }
.live-pill {
  font-size: 0.68rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;
  padding: 2px 7px; border-radius: 999px;
  background: var(--emerald-soft); color: var(--emerald); border: 1px solid rgba(16,185,129,0.28);
}
.nav-links { display: flex; align-items: center; gap: 6px; }
.nav-links a {
  color: var(--text-muted); font-size: 0.9rem; font-weight: 500;
  padding: 7px 11px; border-radius: var(--radius-sm); transition: 0.15s ease;
  text-decoration: none; white-space: nowrap;
}
.nav-links a:hover, .nav-links a.active { color: #fff; background: var(--surface); }
.nav-links a.nav-cta {
  background: var(--accent); color: #fff; font-weight: 600; margin-left: 6px;
}
.nav-links a.nav-cta:hover { background: var(--accent-hover); }
.menu-toggle {
  display: none; background: var(--surface); border: 1px solid var(--border);
  color: var(--text); border-radius: var(--radius-sm); padding: 7px 10px; cursor: pointer;
}

/* Breadcrumbs */
.breadcrumbs {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
  font-size: 0.82rem; color: var(--text-dim); margin: 22px 0 14px;
}
.breadcrumbs a { color: var(--text-muted); }
.breadcrumbs span.sep { color: var(--border-bright); }

/* Hero */
.hero { padding: 44px 0 28px; }
.hero-badge {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 5px 12px; border-radius: 999px; font-size: 0.78rem; font-weight: 600;
  color: var(--emerald); background: var(--emerald-soft); border: 1px solid rgba(16,185,129,0.25);
  margin-bottom: 16px;
}
.pulse-dot {
  width: 7px; height: 7px; border-radius: 50%; background: var(--emerald);
  box-shadow: 0 0 0 3px rgba(16,185,129,0.22);
}
h1 {
  font-size: clamp(1.9rem, 3.6vw, 2.95rem);
  line-height: 1.12; letter-spacing: -0.03em; margin: 0 0 14px; font-weight: 800;
}
h2 {
  font-size: clamp(1.32rem, 2.2vw, 1.72rem);
  letter-spacing: -0.02em; margin: 0 0 12px; font-weight: 700;
}
h3 { font-size: 1.06rem; margin: 0 0 8px; font-weight: 650; }
.hero-sub { font-size: 1.06rem; color: var(--text-muted); max-width: 760px; margin: 0 0 24px; }
.hero-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 24px; }

/* Stats strip */
.stats-grid {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin: 20px 0;
}
.stat-card {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 14px 16px;
}
.stat-label { font-size: 0.74rem; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; }
.stat-value { font-size: 1.45rem; font-weight: 750; color: #fff; margin-top: 4px; font-variant-numeric: tabular-nums; }
.stat-sub { font-size: 0.78rem; color: var(--text-muted); margin-top: 2px; }

/* Cards & Grids */
.card {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 20px;
}
.card-hover { transition: border-color 0.15s ease, transform 0.15s ease; }
.card-hover:hover { border-color: var(--accent); transform: translateY(-1px); text-decoration: none; }
.section { margin-top: 38px; }
.section-head {
  display: flex; align-items: flex-end; justify-content: space-between;
  flex-wrap: wrap; gap: 12px; margin-bottom: 16px;
}
.section-desc { color: var(--text-muted); font-size: 0.94rem; margin: 0; }
.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }

/* Buttons */
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 10px 16px; border-radius: var(--radius-sm); font-size: 0.9rem; font-weight: 600;
  border: 1px solid transparent; cursor: pointer; transition: 0.15s ease;
  text-decoration: none; line-height: 1.2;
}
.btn:hover { text-decoration: none; }
.btn-primary { background: var(--accent); color: #fff; }
.btn-primary:hover { background: var(--accent-hover); color: #fff; }
.btn-emerald { background: var(--emerald); color: #052e16; }
.btn-emerald:hover { background: #34D399; color: #052e16; }
.btn-amber { background: var(--amber); color: #1c1917; }
.btn-amber:hover { background: #FBBF24; color: #1c1917; }
.btn-secondary { background: var(--bg-elevated); border-color: var(--border-bright); color: var(--text); }
.btn-secondary:hover { background: var(--surface-hover); color: #fff; }
.btn-sm { padding: 7px 12px; font-size: 0.82rem; }

/* Badges */
.badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 8px; border-radius: 999px; font-size: 0.72rem; font-weight: 600;
  white-space: nowrap;
}
.badge-indigo { background: var(--accent-soft); color: #A5B4FC; border: 1px solid rgba(99,102,241,0.3); }
.badge-emerald { background: var(--emerald-soft); color: #34D399; border: 1px solid rgba(16,185,129,0.3); }
.badge-amber { background: var(--amber-soft); color: #FBBF24; border: 1px solid rgba(245,158,11,0.3); }
.badge-rose { background: var(--rose-soft); color: #FB7185; border: 1px solid rgba(244,63,94,0.3); }
.badge-muted { background: #1E293B; color: #CBD5E1; border: 1px solid #334155; }

/* Interactive Calculators */
.calc-shell {
  display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 20px; align-items: start;
}
.calc-controls {
  background: var(--bg-elevated); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 18px;
}
.control-group { margin-bottom: 16px; }
.control-group:last-child { margin-bottom: 0; }
.control-label {
  display: flex; justify-content: space-between; align-items: center;
  font-size: 0.84rem; font-weight: 600; color: #CBD5E1; margin-bottom: 7px;
}
.control-value {
  font-family: var(--mono); font-size: 0.84rem; color: #A5B4FC;
  background: var(--accent-soft); padding: 2px 7px; border-radius: 5px;
}
input[type="range"] {
  width: 100%; accent-color: var(--accent); cursor: pointer; height: 6px;
  background: #1E293B; border-radius: 99px;
}
input[type="text"], input[type="number"], input[type="search"], select {
  width: 100%; background: var(--surface); border: 1px solid var(--border-bright);
  color: var(--text); border-radius: var(--radius-sm); padding: 9px 11px;
  font-size: 0.9rem; font-family: var(--font); outline: none;
}
input:focus, select:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(99,102,241,0.18); }
.toggle-row {
  display: flex; align-items: center; justify-content: space-between;
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius-sm); padding: 10px 12px; cursor: pointer;
  font-size: 0.86rem; font-weight: 500;
}
.toggle-row input { width: auto; accent-color: var(--emerald); transform: scale(1.1); }

/* Cost bars */
.bar-list { display: flex; flex-direction: column; gap: 11px; }
.bar-item {
  background: var(--bg-elevated); border: 1px solid var(--border);
  border-radius: 10px; padding: 11px 13px;
}
.bar-item.winner { border-color: rgba(16,185,129,0.55); background: rgba(16,185,129,0.05); }
.bar-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px; font-size: 0.88rem; }
.bar-name { font-weight: 650; color: #fff; display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.bar-name a { color: #fff; }
.bar-cost { font-family: var(--mono); font-weight: 700; color: #fff; font-variant-numeric: tabular-nums; white-space: nowrap; }
.bar-track { height: 9px; background: #1E293B; border-radius: 99px; overflow: hidden; }
.bar-fill { height: 100%; border-radius: 99px; background: linear-gradient(90deg, #6366F1, #818CF8); transition: width 0.25s ease; }
.bar-item.winner .bar-fill { background: linear-gradient(90deg, #059669, #10B981); }
.bar-meta { display: flex; justify-content: space-between; margin-top: 5px; font-size: 0.76rem; color: var(--text-dim); }

/* Tables */
.table-toolbar {
  display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;
  margin-bottom: 14px;
}
.filter-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.tab-btn {
  padding: 6px 12px; border-radius: 999px; font-size: 0.82rem; font-weight: 600;
  background: var(--surface); border: 1px solid var(--border); color: var(--text-muted);
  cursor: pointer; transition: 0.15s ease;
}
.tab-btn:hover { color: #fff; border-color: var(--border-bright); }
.tab-btn.active { background: var(--accent); border-color: var(--accent); color: #fff; }
.search-box { max-width: 280px; width: 100%; }

.table-wrap {
  overflow-x: auto; background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius);
}
table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
th, td { padding: 11px 13px; text-align: left; border-bottom: 1px solid var(--border); white-space: nowrap; }
th {
  background: var(--bg-elevated); color: var(--text-muted); font-size: 0.76rem;
  text-transform: uppercase; letter-spacing: 0.04em; font-weight: 650; user-select: none;
}
th.sortable { cursor: pointer; }
th.sortable:hover { color: #fff; }
tr:last-child td { border-bottom: none; }
tbody tr:hover { background: var(--surface-hover); }
.model-cell-title { font-weight: 650; color: #fff; display: block; }
.model-cell-sub { font-size: 0.75rem; color: var(--text-dim); display: flex; gap: 6px; align-items: center; margin-top: 2px; }
.right { text-align: right; }

/* Code Blocks */
.code-block {
  position: relative; background: #070B12; border: 1px solid var(--border);
  border-radius: var(--radius-sm); overflow: hidden;
}
.code-head {
  display: flex; justify-content: space-between; align-items: center;
  padding: 7px 12px; background: var(--bg-elevated); border-bottom: 1px solid var(--border);
  font-size: 0.76rem; color: var(--text-muted); font-family: var(--mono);
}
.code-block pre {
  margin: 0; padding: 14px; overflow-x: auto; font-size: 0.82rem; line-height: 1.5; color: #E2E8F0;
}
.copy-btn {
  background: var(--surface); border: 1px solid var(--border-bright); color: var(--text);
  border-radius: 6px; padding: 4px 9px; font-size: 0.74rem; cursor: pointer; font-family: var(--font);
}
.copy-btn:hover { border-color: var(--accent); color: #fff; }

/* Affiliate / Monetization Callouts */
.cta-banner {
  background: linear-gradient(135deg, rgba(99,102,241,0.16), rgba(16,185,129,0.10));
  border: 1px solid rgba(99,102,241,0.38); border-radius: var(--radius);
  padding: 20px 22px; display: flex; flex-wrap: wrap; align-items: center;
  justify-content: space-between; gap: 16px;
}
.cta-banner-amber {
  background: linear-gradient(135deg, rgba(245,158,11,0.14), rgba(99,102,241,0.08));
  border: 1px solid rgba(245,158,11,0.36);
}
.gpu-card {
  background: var(--bg-elevated); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 16px; display: flex; flex-direction: column; gap: 10px;
}
.gpu-card:hover { border-color: var(--amber); }
.gpu-card p { margin: 0; font-size: 0.84rem; color: var(--text-muted); flex: 1; }
.ad-slot {
  margin: 24px 0; min-height: 60px; display: flex; align-items: center; justify-content: center;
  border: 1px dashed var(--border); border-radius: var(--radius-sm);
  color: var(--text-dim); font-size: 0.78rem;
}

/* Verdict / Result Boxes */
.result-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px; }
.result-box {
  background: var(--bg-elevated); border: 1px solid var(--border);
  border-radius: var(--radius-sm); padding: 14px;
}
.result-box.highlight { border-color: rgba(16,185,129,0.5); background: rgba(16,185,129,0.06); }
.result-box.warn { border-color: rgba(245,158,11,0.5); background: rgba(245,158,11,0.06); }
.result-k { font-size: 0.74rem; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.04em; font-weight: 600; }
.result-v { font-size: 1.5rem; font-weight: 800; color: #fff; font-variant-numeric: tabular-nums; margin-top: 4px; }
.result-s { font-size: 0.78rem; color: var(--text-muted); margin-top: 3px; }

/* FAQ */
.faq-list { display: flex; flex-direction: column; gap: 10px; }
details.faq-item {
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-sm);
  padding: 13px 16px;
}
details.faq-item summary {
  cursor: pointer; font-weight: 650; color: #fff; font-size: 0.95rem; list-style: none;
}
details.faq-item summary::-webkit-details-marker { display: none; }
details.faq-item p { margin: 10px 0 0; color: var(--text-muted); font-size: 0.9rem; line-height: 1.6; }

/* Comparison pills */
.link-chip-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.link-chip {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 11px 14px; background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius-sm); color: var(--text); font-size: 0.86rem; font-weight: 600;
  transition: 0.15s ease; text-decoration: none;
}
.link-chip:hover { border-color: var(--accent); background: var(--surface-hover); color: #fff; text-decoration: none; }
.link-chip span.sub { font-size: 0.74rem; color: var(--text-dim); font-weight: 500; white-space: nowrap; }

/* Prose legal pages */
.prose { max-width: 820px; }
.prose h2 { margin-top: 28px; }
.prose p, .prose li { color: var(--text-muted); font-size: 0.95rem; line-height: 1.7; }
.prose ul { padding-left: 20px; }

/* Footer */
.site-footer {
  border-top: 1px solid var(--border); background: #070A12;
  padding: 36px 0 28px; margin-top: auto;
}
.footer-grid {
  display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 24px; margin-bottom: 24px;
}
.footer-col h4 {
  font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.05em;
  color: var(--text-dim); margin: 0 0 10px;
}
.footer-col ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 7px; }
.footer-col a { color: var(--text-muted); font-size: 0.86rem; }
.footer-col a:hover { color: #fff; }
.footer-bottom {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
  padding-top: 18px; border-top: 1px solid var(--border); font-size: 0.8rem; color: var(--text-dim);
}

/* Toast */
.toast {
  position: fixed; bottom: 20px; right: 20px; z-index: 99;
  background: var(--emerald); color: #052e16; font-weight: 700; font-size: 0.86rem;
  padding: 10px 16px; border-radius: 8px; box-shadow: 0 10px 30px rgba(0,0,0,0.45);
  opacity: 0; transform: translateY(10px); pointer-events: none; transition: 0.2s ease;
}
.toast.show { opacity: 1; transform: translateY(0); }

@media (max-width: 960px) {
  .calc-shell { grid-template-columns: 1fr; }
  .stats-grid, .grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .grid-3, .link-chip-grid, .result-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .footer-grid { grid-template-columns: 1fr 1fr; }
}

@media (max-width: 680px) {
  .nav-links {
    display: none; position: absolute; top: 64px; left: 0; right: 0;
    background: var(--bg-elevated); border-bottom: 1px solid var(--border);
    flex-direction: column; padding: 12px 16px; align-items: stretch;
  }
  .nav-links.open { display: flex; }
  .nav-links a.nav-cta { margin-left: 0; text-align: center; }
  .menu-toggle { display: inline-flex; }
  .grid-2, .grid-3, .grid-4, .stats-grid, .link-chip-grid, .result-grid { grid-template-columns: 1fr; }
  .footer-grid { grid-template-columns: 1fr; }
}
`;
