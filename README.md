# TokenMeter

**Live LLM API Pricing, Prompt Caching, Open-Weight GPU VRAM & Self-Hosting Break-Even Calculators** — auto-updated daily via GitHub Actions.

👉 **Live Site:** [https://jack36631106.github.io/tokenmeter/](https://jack36631106.github.io/tokenmeter/)

## Features
- **300+ Interactive Programmatic SEO Pages** built with a zero-dependency Node.js static site generator
- **Daily Autonomous Sync** (`02:15 UTC` GitHub Actions cron) pulling live model pricing, prompt cache reads, batch pricing, and Artificial Analysis benchmarks from OpenRouter
- **8 Specialized FinOps Workload Calculators**:
  - RAG Chatbot Cost
  - AI Coding Agent Cost
  - LLM VRAM & Cloud GPU Sizing
  - API vs Self-Hosted Break-Even
  - Prompt Caching & Batch API Savings
  - Multimodal Vision & PDF Extraction Cost
  - n8n & Dify Self-Hosted VPS vs Zapier
  - AI SaaS Gross Margin & Pricing
- **Open Machine-Readable Data**:
  - Live JSON: [`/api/models.json`](https://jack36631106.github.io/tokenmeter/api/models.json)
  - Live Routing Tiers: [`/api/router-tiers.json`](https://jack36631106.github.io/tokenmeter/api/router-tiers.json)
  - CSV Export: [`/api/models.csv`](https://jack36631106.github.io/tokenmeter/api/models.csv)
  - AI Agent Summary: [`/llms.txt`](https://jack36631106.github.io/tokenmeter/llms.txt)
- **Automated IndexNow Search Engine Notification** & post-deploy funnel health verification on every run

## Pro Kit v2.0 (Drop-In OpenAI Smart Proxy & FinOps Auditor)
Need to cut production LLM spend automatically? **[TokenMeter FinOps Pro Kit v2.0](https://jackyverse662.gumroad.com/l/tokenmeter)** ships a zero-dependency local OpenAI-compatible smart proxy with live telemetry dashboard, daily auto-synced 6-tier Node.js/TypeScript & Python streaming SDKs, multi-format CSV/JSONL → Executive HTML log auditor, formula spreadsheet, and 20 Before/After prompt compression blueprints.
- Overview: [https://jack36631106.github.io/tokenmeter/pro-kit/](https://jack36631106.github.io/tokenmeter/pro-kit/)
- Self-Service Docs: [https://jack36631106.github.io/tokenmeter/docs/](https://jack36631106.github.io/tokenmeter/docs/)

## Local Development
```bash
npm run fetch-data   # Refresh data/models-snapshot.json from OpenRouter
npm run build        # Build 300+ static pages into dist/
npm run verify       # Verify internal links, basePath prefixes, and JSON-LD
```

## License
MIT License. See [LICENSE](LICENSE).
