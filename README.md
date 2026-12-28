# TokenMeter

LLM API token rates, GPU memory sizing, and routing benchmarks synced daily from public OpenRouter endpoints via GitHub Actions.

Live site: [https://jack36631106.github.io/tokenmeter/](https://jack36631106.github.io/tokenmeter/)

## What is included
- **306 static interactive pages** built with a zero-dependency Node.js static site generator (pure light-paper editorial layout, no dark mode, strict CSP + SHA-384 SRI)
- **Daily sync (`02:15 UTC`)** pulling token pricing, prompt-cache reads, batch discounts, tool/JSON support, and Artificial Analysis / Design Arena benchmarks
- **Benchmark score vs. token price chart** (Pareto frontier across Intelligence, Coding Agent, and Arena Elo)
- **Model directory & 4 production defaults** (`/models/`) with interactive filtering by provider, license, capability, and price ceiling, plus global `Ctrl+K` quick-jump
- **2-tier routing simulator & 3-way comparator** (`/compare/?models=...`) with shareable URLs and a 20-row local browser CSV/JSONL usage-log auditor preview (`/pro-kit/#log-auditor`)
- **9 workload calculators**:
  1. Prompt Token Counter & Agent Loop Cost
  2. RAG Chatbot API Cost
  3. AI Coding Agent Cost
  4. LLM VRAM & Cloud GPU Sizing (Dense & MoE + KV cache quant)
  5. API vs Self-Hosted GPU Break-Even
  6. Prompt Caching & Batch API Savings
  7. Multimodal Vision & PDF Extraction Cost
  8. n8n & Dify Self-Hosted VPS vs Zapier
  9. AI SaaS Gross Margin & Pricing
- **Open data feeds**:
  - [`/api/models.json`](https://jack36631106.github.io/tokenmeter/api/models.json)
  - [`/api/router-tiers.json`](https://jack36631106.github.io/tokenmeter/api/router-tiers.json)
  - [`/api/kit-manifest.json`](https://jack36631106.github.io/tokenmeter/api/kit-manifest.json)
  - [`/api/models.csv`](https://jack36631106.github.io/tokenmeter/api/models.csv)
  - [`/llms.txt`](https://jack36631106.github.io/tokenmeter/llms.txt)

## TokenMeter Local Router & Log Auditor (v2.0)
A 17-file, zero-dependency local kit ($19 one-time via [Gumroad](https://jackyverse662.gumroad.com/l/tokenmeter)) providing a multi-provider OpenAI-compatible AI gateway on `http://127.0.0.1:8787/v1` (OpenRouter, OpenAI, Anthropic, DeepSeek, Gemini, Groq, and `$0` local Ollama), a 6-workspace Super Admin workbench (`/dashboard` with Virtual API Keys `tm_vk_...`, custom routing rules, kill-switch, SVG cost analytics, trace inspector, and prompt compressor), daily cloud-synced 6-tier Node.js/TypeScript and Python stdlib routers with hard USD budget caps, and an unlimited CSV/JSON/JSONL log auditor with route-level migration plans.
- Product overview & 20-row browser log audit: [https://jack36631106.github.io/tokenmeter/pro-kit/](https://jack36631106.github.io/tokenmeter/pro-kit/)
- Exact CLI, env var & API docs: [https://jack36631106.github.io/tokenmeter/docs/](https://jack36631106.github.io/tokenmeter/docs/)

## Local development
```bash
npm run fetch-data      # Refresh data/models-snapshot.json from OpenRouter
npm run build           # Build 306 static pages into dist/
npm run verify          # Check internal links, basePath prefixes, and JSON-LD
npm run audit:security  # Verify CSP, SHA-384 SRI, secret scan, and allowlists
```

## License
MIT License. See [LICENSE](LICENSE).
