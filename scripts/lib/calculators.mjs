import { escapeHtml, safeJsonInline, shortModelName } from './utils.mjs';
import {
  renderLayout,
  renderBreadcrumbs,
  renderFaqSection,
  makeFaqJsonLd,
  renderProKitBanner,
  renderGpuAffiliateGrid,
} from './templates.mjs';

export const CALCULATOR_META = [
  {
    slug: 'rag-chatbot-cost',
    title: 'RAG Chatbot API Cost Calculator',
    shortTitle: 'RAG Chatbot Cost',
    tag: 'Production AI',
    desc: 'Estimate monthly LLM token bills for customer support and internal RAG chatbots factoring in retrieved chunks, multi-turn history, and prompt caching.',
  },
  {
    slug: 'ai-coding-agent-cost',
    title: 'AI Coding Agent Cost Calculator',
    shortTitle: 'AI Coding Agent',
    tag: 'Dev Teams',
    desc: 'Compare API-metered coding agents (Claude Code, Cursor BYO-Key, OpenHands, Aider) against flat $20/dev/mo seats using realistic repo context sizes.',
  },
  {
    slug: 'llm-vram-gpu-calculator',
    title: 'LLM VRAM & Cloud GPU Sizing Calculator',
    shortTitle: 'VRAM & GPU Sizer',
    tag: 'Open-Weight',
    desc: 'Calculate exact GPU VRAM for weights, KV cache, and concurrent users across FP16, INT8, Q6_K, Q5_K_M, Q4_K_M, and IQ3_XS quantizations.',
  },
  {
    slug: 'api-vs-self-hosted-break-even',
    title: 'LLM API vs Self-Hosted GPU Break-Even Calculator',
    shortTitle: 'API vs Self-Hosted',
    tag: 'FinOps',
    desc: 'Find the exact daily token volume where renting a dedicated cloud GPU beats paying per-token API fees.',
  },
  {
    slug: 'prompt-caching-batch-savings',
    title: 'Prompt Caching & Batch API Savings Calculator',
    shortTitle: 'Caching & Batch',
    tag: 'Cost Cutting',
    desc: 'Model compounding monthly savings from combining shared system prompt caching with asynchronous 50%-off Batch API queues.',
  },
  {
    slug: 'multimodal-vision-token-cost',
    title: 'Multimodal Vision & PDF Extraction Cost Calculator',
    shortTitle: 'Vision & PDF Cost',
    tag: 'Multimodal',
    desc: 'Compare live monthly API costs for OCR, receipt parsing, image tagging, and PDF extraction across vision-capable LLMs.',
  },
  {
    slug: 'n8n-dify-self-hosted-vps',
    title: 'n8n & Dify Self-Hosted VPS vs Zapier Calculator',
    shortTitle: 'n8n / Dify VPS',
    tag: 'Automation',
    desc: 'See how much you save every month by self-hosting n8n, Dify, or LiteLLM on a $6.99–$19.99/mo KVM VPS instead of Zapier or SaaS workflow plans.',
  },
  {
    slug: 'saas-ai-margin-calculator',
    title: 'AI SaaS Gross Margin & Pricing Calculator',
    shortTitle: 'SaaS AI Margin',
    tag: 'Founders',
    desc: 'Model unit economics for AI-powered SaaS products including LLM COGS, payment processing fees, net gross margin %, and per-user AI budgets.',
  },
];

function modelOptions(models) {
  return models
    .map((m) => `<option value="${escapeHtml(m.slug)}">${escapeHtml(shortModelName(m.name))} ($${m.inputPer1M}/$${m.outputPer1M} per 1M)</option>`)
    .join('\n');
}

function slimModels(models) {
  return models.map((m) => ({
    slug: m.slug,
    shortName: shortModelName(m.name),
    provider: m.provider,
    inputPer1M: m.inputPer1M,
    outputPer1M: m.outputPer1M,
    cacheReadPer1M: m.cacheReadPer1M,
    batchInputPer1M: m.batchInputPer1M,
    batchOutputPer1M: m.batchOutputPer1M,
    contextLength: m.contextLength,
  }));
}

export function renderCalculatorsHub(ctx) {
  const bodyHtml = `<div class="container">
    ${renderBreadcrumbs([{ label: 'Home', href: '/' }, { label: 'Calculators' }], ctx.urlFor)}
    <div class="section-head" style="margin-top:8px;">
      <div>
        <h1>LLM FinOps & Infrastructure Calculators</h1>
        <p class="section-desc">8 free, live-priced interactive calculators for developers, AI founders, and infrastructure teams.</p>
      </div>
    </div>
    <div class="grid-2">
      ${CALCULATOR_META.map(
        (c) => `<a class="card card-hover" href="${escapeHtml(ctx.urlFor(`/calculators/${c.slug}/`))}" style="display:flex;flex-direction:column;gap:8px;color:inherit;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="badge badge-indigo">${escapeHtml(c.tag)}</span>
            <span style="font-size:0.82rem;color:var(--accent-hover);font-weight:600;">Open →</span>
          </div>
          <h2 style="font-size:1.18rem;margin:0;color:#fff;">${escapeHtml(c.title)}</h2>
          <p style="margin:0;color:var(--text-muted);font-size:0.9rem;">${escapeHtml(c.desc)}</p>
        </a>`
      ).join('\n')}
    </div>
    <div class="section">${renderProKitBanner(ctx)}</div>
  </div>`;

  return renderLayout({
    title: 'Free LLM FinOps, VRAM & AI Infrastructure Calculators',
    description: '8 interactive AI cost calculators: RAG chatbot, coding agent, VRAM GPU sizing, API vs self-hosted break-even, prompt caching, vision PDF OCR, n8n VPS, and SaaS AI margins.',
    canonicalPath: '/calculators/',
    activeNav: 'calculators',
    bodyHtml,
    ctx,
  });
}

export function renderCalculatorPage(calc, ctx) {
  const allTopModels = ctx.priorityModels.slice(0, 60);
  const visionModels = ctx.models.filter((m) => m.modalities.hasVision).slice(0, 20);
  const slimTop = slimModels(allTopModels);
  const slimVision = slimModels(visionModels.length >= 6 ? visionModels : allTopModels.slice(0, 12));

  let mainWidget = '';
  let extraDataScript = '';
  let calcDataAttr = '';
  let ctaSection = '';
  let faqs = [];

  if (calc.slug === 'rag-chatbot-cost') {
    calcDataAttr = 'rag';
    extraDataScript = `<script>window.__TM_CALC_MODELS__=${safeJsonInline(slimTop)};</script>`;
    mainWidget = `<div class="calc-shell">
      <div class="calc-controls">
        <div class="control-group"><label class="control-label" for="rag-model">Model</label><select id="rag-model">${modelOptions(allTopModels)}</select></div>
        <div class="control-group"><div class="control-label"><span>Daily Conversations</span><span class="control-value" id="rag-convs-val">1,000</span></div><input id="rag-convs" type="range" min="100" max="50000" step="100" value="1000" /></div>
        <div class="control-group"><div class="control-label"><span>Turns / Conversation</span><span class="control-value" id="rag-turns-val">5</span></div><input id="rag-turns" type="range" min="1" max="20" step="1" value="5" /></div>
        <div class="control-group"><div class="control-label"><span>RAG Chunks / Turn</span><span class="control-value" id="rag-chunks-val">5</span></div><input id="rag-chunks" type="range" min="1" max="20" step="1" value="5" /></div>
        <div class="control-group"><div class="control-label"><span>Tokens / Chunk</span><span class="control-value" id="rag-chunk-tok-val">400 tok</span></div><input id="rag-chunk-tok" type="range" min="100" max="1200" step="50" value="400" /></div>
        <div class="control-group"><div class="control-label"><span>Prompt Cache Hit Rate</span><span class="control-value" id="rag-cache-val">35%</span></div><input id="rag-cache" type="range" min="0" max="90" step="5" value="35" /></div>
        <div class="control-group"><div class="control-label"><span>Avg Output / Turn</span><span class="control-value" id="rag-out-val">300 tok</span></div><input id="rag-out" type="range" min="50" max="1500" step="50" value="300" /></div>
      </div>
      <div class="card">
        <div class="result-grid">
          <div class="result-box highlight"><div class="result-k">Monthly LLM Bill</div><div class="result-v" id="rag-monthly">—</div><div class="result-s" id="rag-tokens-sub">—</div></div>
          <div class="result-box"><div class="result-k">Cost / Conversation</div><div class="result-v" id="rag-per-conv">—</div><div class="result-s">Full multi-turn session</div></div>
          <div class="result-box"><div class="result-k">Cache Savings / Mo</div><div class="result-v" id="rag-saved">—</div><div class="result-s">vs 0% cache hit rate</div></div>
        </div>
        <p style="color:var(--text-muted);font-size:0.9rem;margin:0;">Formula adds ~600 tokens/turn for system instructions, tool schemas, and recent chat history on top of retrieved RAG context chunks.</p>
      </div>
    </div>`;
    ctaSection = renderProKitBanner(ctx, true);
    faqs = [
      { q: 'How do I cut RAG chatbot token costs by 50% or more?', a: 'Route simple FAQ turns to a fast Flash model, enable prefix prompt caching for static system instructions and shared policy docs, and compress retrieved chunks with a reranker before sending them to the LLM.' },
      { q: 'How many tokens is a typical RAG chunk?', a: 'Most production vector databases chunk documents between 250 and 500 tokens with 10–15% overlap.' },
    ];
  } else if (calc.slug === 'ai-coding-agent-cost') {
    calcDataAttr = 'coding';
    extraDataScript = `<script>window.__TM_CALC_MODELS__=${safeJsonInline(slimTop)};</script>`;
    mainWidget = `<div class="calc-shell">
      <div class="calc-controls">
        <div class="control-group"><label class="control-label" for="code-model">Model</label><select id="code-model">${modelOptions(allTopModels)}</select></div>
        <div class="control-group"><div class="control-label"><span>Developers</span><span class="control-value" id="code-devs-val">5 devs</span></div><input id="code-devs" type="range" min="1" max="100" step="1" value="5" /></div>
        <div class="control-group"><div class="control-label"><span>Tasks / Dev / Day</span><span class="control-value" id="code-tasks-val">12/day</span></div><input id="code-tasks" type="range" min="2" max="50" step="1" value="12" /></div>
        <div class="control-group"><div class="control-label"><span>Agent Steps / Task</span><span class="control-value" id="code-steps-val">6 steps</span></div><input id="code-steps" type="range" min="1" max="20" step="1" value="6" /></div>
        <div class="control-group"><div class="control-label"><span>Repo Context / Step</span><span class="control-value" id="code-ctx-val">18,000 tok</span></div><input id="code-ctx" type="range" min="2000" max="120000" step="1000" value="18000" /></div>
        <div class="control-group"><div class="control-label"><span>Prompt Cache Hit Rate</span><span class="control-value" id="code-cache-val">70%</span></div><input id="code-cache" type="range" min="0" max="95" step="5" value="70" /></div>
      </div>
      <div class="card">
        <div class="result-grid">
          <div class="result-box highlight"><div class="result-k">Team Monthly Cost</div><div class="result-v" id="code-monthly">—</div><div class="result-s">22 working days / month</div></div>
          <div class="result-box"><div class="result-k">Cost / Developer</div><div class="result-v" id="code-per-dev">—</div><div class="result-s">Includes ~900 out tok/step</div></div>
          <div class="result-box"><div class="result-k">vs $20 Flat Seat</div><div class="result-v" id="code-vs-seat" style="font-size:1.15rem;">—</div><div class="result-s">Break-even benchmark</div></div>
        </div>
        <p style="color:var(--text-muted);font-size:0.9rem;margin:0;">Agentic loops re-read large repository context on every tool call. High prompt cache hit rates (60–85%) dramatically reduce billed input tokens.</p>
      </div>
    </div>`;
    ctaSection = renderProKitBanner(ctx, true);
    faqs = [
      { q: 'Why are prompt caches essential for coding agents?', a: 'Multi-step coding agents resend the same file tree and system prompt repeatedly. Cached reads cost 5%–10% of normal input tokens on most frontier APIs.' },
    ];
  } else if (calc.slug === 'llm-vram-gpu-calculator') {
    calcDataAttr = 'vram';
    extraDataScript = `<script>window.__TM_GPUS__=${safeJsonInline(ctx.gpuBenchmarks.gpus)};</script>`;
    mainWidget = `<div class="calc-shell">
      <div class="calc-controls">
        <div class="control-group"><div class="control-label"><span>Model Parameters</span><span class="control-value" id="vr-params-val">70B</span></div><input id="vr-params" type="range" min="1" max="671" step="1" value="70" /></div>
        <div class="control-group"><label class="control-label" for="vr-quant">Quantization</label>
          <select id="vr-quant">
            <option value="fp16">FP16 (16-bit full precision)</option>
            <option value="bf16">BF16 (Brain Float 16)</option>
            <option value="int8">INT8 / FP8 (8-bit)</option>
            <option value="q6">Q6_K (~6.6-bit)</option>
            <option value="q5">Q5_K_M (~5.6-bit)</option>
            <option value="q4" selected>Q4_K_M (~4.6-bit recommended)</option>
            <option value="iq3">IQ3_XS (~3.5-bit ultra-compact)</option>
          </select>
        </div>
        <div class="control-group"><div class="control-label"><span>Context Length</span><span class="control-value" id="vr-ctx-val">16K</span></div><input id="vr-ctx" type="range" min="4" max="128" step="4" value="16" /></div>
        <div class="control-group"><div class="control-label"><span>Concurrent Requests</span><span class="control-value" id="vr-conc-val">4 users</span></div><input id="vr-conc" type="range" min="1" max="64" step="1" value="4" /></div>
      </div>
      <div class="card">
        <div class="result-grid">
          <div class="result-box highlight"><div class="result-k">Estimated VRAM Needed</div><div class="result-v" id="vr-total">—</div><div class="result-s" id="vr-breakdown">—</div></div>
          <div class="result-box" style="grid-column:span 2;"><div class="result-k">Recommended Cloud GPU Tier</div><div class="result-v" id="vr-gpu">—</div><div class="result-s" id="vr-gpu-cost">—</div></div>
        </div>
        <div class="table-wrap" style="margin-top:14px;">
          <table>
            <thead><tr><th>GPU Tier</th><th>VRAM</th><th class="right">$/Hour</th><th class="right">24/7 Monthly</th><th>Provider</th></tr></thead>
            <tbody>
              ${ctx.gpuBenchmarks.gpus.map((g) => `<tr><td><strong>${escapeHtml(g.name)}</strong></td><td>${g.vramGB} GB</td><td class="right num">$${g.hourlyUsd.toFixed(2)}</td><td class="right num">$${g.monthly24x7Usd.toLocaleString('en-US')}</td><td>${escapeHtml(g.providerLabel)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
    ctaSection = `<h2 style="margin-bottom:12px;">Deploy Open-Weight Models on Cloud GPUs</h2>${renderGpuAffiliateGrid(ctx, ['runpod', 'vultr', 'digitalocean'])}`;
    faqs = [
      { q: 'Does Q4_K_M quantization hurt accuracy noticeably?', a: 'For 7B–70B+ instruction models, Q4_K_M typically preserves 97–99% of FP16 task quality while cutting GPU VRAM requirements by nearly 70%.' },
      { q: 'Why does KV cache grow with concurrent users?', a: 'Each active request holds attention keys and values for its entire context length. Production engines like vLLM use PagedAttention to share memory efficiently.' },
    ];
  } else if (calc.slug === 'api-vs-self-hosted-break-even') {
    calcDataAttr = 'breakeven';
    mainWidget = `<div class="calc-shell">
      <div class="calc-controls">
        <div class="control-group"><div class="control-label"><span>Blended API Price ($/1M)</span><span class="control-value" id="be-api-val">$0.80/1M</span></div><input id="be-api" type="range" min="0.05" max="15" step="0.05" value="0.80" /></div>
        <div class="control-group"><div class="control-label"><span>Cloud GPU Hourly Rate</span><span class="control-value" id="be-gpu-hr-val">$0.89/hr</span></div><input id="be-gpu-hr" type="range" min="0.20" max="12" step="0.05" value="0.89" /></div>
        <div class="control-group"><div class="control-label"><span>GPU Active Hours / Day</span><span class="control-value" id="be-hrs-val">24 hr/day</span></div><input id="be-hrs" type="range" min="2" max="24" step="1" value="24" /></div>
        <div class="control-group"><div class="control-label"><span>Daily Token Volume (M)</span><span class="control-value" id="be-vol-val">30M tok/day</span></div><input id="be-vol" type="range" min="1" max="500" step="1" value="30" /></div>
      </div>
      <div class="card">
        <div class="result-grid">
          <div class="result-box"><div class="result-k">Managed API / Month</div><div class="result-v" id="be-api-mo">—</div></div>
          <div class="result-box"><div class="result-k">Dedicated GPU / Month</div><div class="result-v" id="be-gpu-mo">—</div></div>
          <div class="result-box highlight"><div class="result-k">Break-Even Volume</div><div class="result-v" id="be-threshold">—</div></div>
        </div>
        <p id="be-verdict" style="font-size:1rem;font-weight:650;margin:8px 0 0;"></p>
      </div>
    </div>`;
    ctaSection = `<h2 style="margin-bottom:12px;">Compare Dedicated GPU Hosting Providers</h2>${renderGpuAffiliateGrid(ctx, ['runpod', 'vultr', 'digitalocean'])}`;
    faqs = [
      { q: 'When should I stay on serverless LLM APIs instead of renting a GPU?', a: 'If your traffic is bursty or below the daily break-even token threshold, serverless APIs eliminate idle GPU spend and DevOps overhead.' },
    ];
  } else if (calc.slug === 'prompt-caching-batch-savings') {
    calcDataAttr = 'caching';
    extraDataScript = `<script>window.__TM_CALC_MODELS__=${safeJsonInline(slimTop)};</script>`;
    mainWidget = `<div class="calc-shell">
      <div class="calc-controls">
        <div class="control-group"><label class="control-label" for="pc-model">Model</label><select id="pc-model">${modelOptions(allTopModels)}</select></div>
        <div class="control-group"><div class="control-label"><span>Requests / Day</span><span class="control-value" id="pc-rpd-val">20,000/day</span></div><input id="pc-rpd" type="range" min="500" max="200000" step="500" value="20000" /></div>
        <div class="control-group"><div class="control-label"><span>Shared Prefix Tokens</span><span class="control-value" id="pc-prefix-val">4,000 tok</span></div><input id="pc-prefix" type="range" min="200" max="30000" step="200" value="4000" /></div>
        <div class="control-group"><div class="control-label"><span>Variable User Tokens</span><span class="control-value" id="pc-var-val">600 tok</span></div><input id="pc-var" type="range" min="100" max="10000" step="100" value="600" /></div>
        <div class="control-group"><div class="control-label"><span>Cache Hit Rate</span><span class="control-value" id="pc-hit-val">80%</span></div><input id="pc-hit" type="range" min="0" max="95" step="5" value="80" /></div>
        <div class="control-group"><div class="control-label"><span>Async Batch Queue %</span><span class="control-value" id="pc-batch-val">40%</span></div><input id="pc-batch" type="range" min="0" max="100" step="5" value="40" /></div>
      </div>
      <div class="card">
        <div class="result-grid">
          <div class="result-box"><div class="result-k">Unoptimized Bill</div><div class="result-v" id="pc-base">—</div></div>
          <div class="result-box highlight"><div class="result-k">Optimized Bill</div><div class="result-v" id="pc-opt">—</div></div>
          <div class="result-box highlight"><div class="result-k">Total Saved</div><div class="result-v" id="pc-save">—</div><div class="result-s" id="pc-pct">—</div></div>
        </div>
        <p style="color:var(--text-muted);font-size:0.9rem;margin:0;">Always place static instructions, JSON schemas, and few-shot examples at the very start of the prompt to maximize prefix cache hits.</p>
      </div>
    </div>`;
    ctaSection = renderProKitBanner(ctx, true);
    faqs = [
      { q: 'Can I combine Prompt Caching with Batch API?', a: 'Yes on many providers — non-urgent offline jobs like nightly summarization, enrichment, and evals can stack both discounts for dramatic savings.' },
    ];
  } else if (calc.slug === 'multimodal-vision-token-cost') {
    calcDataAttr = 'vision';
    extraDataScript = `<script>window.__TM_CALC_MODELS__=${safeJsonInline(slimVision)};</script>`;
    mainWidget = `<div class="calc-shell">
      <div class="calc-controls">
        <div class="control-group"><div class="control-label"><span>Images / Day</span><span class="control-value" id="vis-imgs-val">1,000/day</span></div><input id="vis-imgs" type="range" min="0" max="50000" step="100" value="1000" /></div>
        <div class="control-group"><label class="control-label" for="vis-res">Image Resolution Tier</label>
          <select id="vis-res">
            <option value="512">512px (~255 input tokens)</option>
            <option value="1024" selected>1024px (~765 input tokens)</option>
            <option value="2048">2048px High-Detail (~1,445 tokens)</option>
          </select>
        </div>
        <div class="control-group"><div class="control-label"><span>PDF Pages / Day</span><span class="control-value" id="vis-pdfs-val">500/day</span></div><input id="vis-pdfs" type="range" min="0" max="20000" step="100" value="500" /></div>
        <div class="control-group"><div class="control-label"><span>Extracted Output Tokens</span><span class="control-value" id="vis-out-val">350 tok</span></div><input id="vis-out" type="range" min="50" max="2000" step="50" value="350" /></div>
      </div>
      <div class="card">
        <h3 style="margin-bottom:12px;">Cheapest Multimodal Vision Models (Monthly)</h3>
        <div class="bar-list" id="vis-bars"></div>
      </div>
    </div>`;
    ctaSection = renderProKitBanner(ctx, true);
    faqs = [
      { q: 'How are images billed on LLM APIs?', a: 'Most vision models convert images into visual patch tokens scaled by resolution tiles. Downscaling receipts or thumbnails from 2048px to 1024px often cuts cost in half without hurting OCR accuracy.' },
    ];
  } else if (calc.slug === 'n8n-dify-self-hosted-vps') {
    calcDataAttr = 'vps';
    mainWidget = `<div class="calc-shell">
      <div class="calc-controls">
        <div class="control-group"><div class="control-label"><span>Monthly Workflow Runs</span><span class="control-value" id="vps-execs-val">25,000/mo</span></div><input id="vps-execs" type="range" min="1000" max="500000" step="1000" value="25000" /></div>
        <div class="control-group"><div class="control-label"><span>Avg Steps / Workflow</span><span class="control-value" id="vps-nodes-val">5 steps</span></div><input id="vps-nodes" type="range" min="2" max="20" step="1" value="5" /></div>
      </div>
      <div class="card">
        <div class="result-grid">
          <div class="result-box"><div class="result-k">Zapier SaaS (Est.)</div><div class="result-v" id="vps-zapier">—</div><div class="result-s">Billed per task/step</div></div>
          <div class="result-box"><div class="result-k">n8n Cloud (Est.)</div><div class="result-v" id="vps-n8n">—</div><div class="result-s">Billed per execution</div></div>
          <div class="result-box highlight"><div class="result-k">Self-Hosted KVM VPS</div><div class="result-v" id="vps-self">—</div><div class="result-s" id="vps-tier">—</div></div>
        </div>
        <p style="color:var(--text-muted);font-size:0.9rem;margin:0;">One Docker Compose VPS can run n8n, Dify, LiteLLM proxy, Postgres, and Redis simultaneously with unlimited workflow executions.</p>
      </div>
    </div>`;
    ctaSection = `<h2 style="margin-bottom:12px;">Recommended VPS Hosts for Self-Hosted n8n & Dify</h2>${renderGpuAffiliateGrid(ctx, ['hostinger', 'digitalocean', 'vultr'])}`;
    faqs = [
      { q: 'How much RAM do I need to self-host n8n or Dify?', a: '4 GB RAM easily runs n8n with tens of thousands of monthly workflows. For Dify + vector database (Qdrant/Weaviate), choose an 8 GB to 16 GB KVM VPS.' },
    ];
  } else if (calc.slug === 'saas-ai-margin-calculator') {
    calcDataAttr = 'saas';
    extraDataScript = `<script>window.__TM_CALC_MODELS__=${safeJsonInline(slimTop)};</script>`;
    mainWidget = `<div class="calc-shell">
      <div class="calc-controls">
        <div class="control-group"><label class="control-label" for="sm-model">Primary Model</label><select id="sm-model">${modelOptions(allTopModels)}</select></div>
        <div class="control-group"><div class="control-label"><span>Subscription Price</span><span class="control-value" id="sm-price-val">$29/mo</span></div><input id="sm-price" type="range" min="5" max="299" step="1" value="29" /></div>
        <div class="control-group"><div class="control-label"><span>Active Paying Users</span><span class="control-value" id="sm-users-val">500</span></div><input id="sm-users" type="range" min="10" max="10000" step="10" value="500" /></div>
        <div class="control-group"><div class="control-label"><span>AI Queries / User / Day</span><span class="control-value" id="sm-qday-val">20/day</span></div><input id="sm-qday" type="range" min="1" max="200" step="1" value="20" /></div>
        <div class="control-group"><div class="control-label"><span>Total Tokens / Query</span><span class="control-value" id="sm-tok-val">2,000 tok</span></div><input id="sm-tok" type="range" min="300" max="20000" step="100" value="2000" /></div>
        <div class="control-group"><div class="control-label"><span>Payment Fee %</span><span class="control-value" id="sm-stripe-val">3.5%</span></div><input id="sm-stripe" type="range" min="1.5" max="10" step="0.5" value="3.5" /></div>
      </div>
      <div class="card">
        <div class="result-grid">
          <div class="result-box"><div class="result-k">Monthly Revenue (MRR)</div><div class="result-v" id="sm-rev">—</div></div>
          <div class="result-box"><div class="result-k">LLM API COGS</div><div class="result-v" id="sm-cogs">—</div></div>
          <div class="result-box highlight" id="sm-margin-box"><div class="result-k">Net Gross Margin</div><div class="result-v" id="sm-margin">—</div><div class="result-s" id="sm-sub">—</div></div>
        </div>
        <p style="color:var(--text-muted);font-size:0.9rem;margin:0;">Healthy AI SaaS businesses target ≥70% gross margin after LLM inference and payment processing fees. Heavy power users should trigger automatic fallback to Flash-tier models.</p>
      </div>
    </div>`;
    ctaSection = renderProKitBanner(ctx, true);
    faqs = [
      { q: 'What gross margin should an AI SaaS product target?', a: 'Traditional SaaS sits at 80–90%, while healthy AI SaaS products target 70–82% gross margin by combining smart model routing, prompt caching, and fair-use quotas.' },
    ];
  }

  const otherCalcs = CALCULATOR_META.filter((c) => c.slug !== calc.slug);

  const bodyHtml = `<div class="container">
    ${renderBreadcrumbs([
      { label: 'Home', href: '/' },
      { label: 'Calculators', href: '/calculators/' },
      { label: calc.shortTitle },
    ], ctx.urlFor)}
    <div style="margin:8px 0 20px;">
      <span class="badge badge-indigo" style="margin-bottom:8px;">${escapeHtml(calc.tag)}</span>
      <h1>${escapeHtml(calc.title)}</h1>
      <p class="hero-sub" style="margin-bottom:0;">${escapeHtml(calc.desc)}</p>
    </div>

    ${mainWidget}

    <section class="section">
      ${ctaSection}
    </section>

    ${renderFaqSection(faqs)}

    <section class="section">
      <h2>More Free FinOps Calculators</h2>
      <div class="link-chip-grid">
        ${otherCalcs
          .map(
            (c) => `<a class="link-chip" href="${escapeHtml(ctx.urlFor(`/calculators/${c.slug}/`))}">
            <span>${escapeHtml(c.shortTitle)}</span><span class="sub">${escapeHtml(c.tag)} →</span>
          </a>`
          )
          .join('\n')}
      </div>
    </section>
  </div>`;

  const html = renderLayout({
    title: calc.title,
    description: calc.desc,
    canonicalPath: `/calculators/${calc.slug}/`,
    activeNav: 'calculators',
    bodyHtml,
    ctx,
    extraScript: extraDataScript,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: calc.title,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        url: ctx.fullUrlFor(`/calculators/${calc.slug}/`),
        description: calc.desc,
      },
      makeFaqJsonLd(faqs),
    ],
  });

  return html.replace('<body ', `<body data-calc-type="${escapeHtml(calcDataAttr)}" `);
}
