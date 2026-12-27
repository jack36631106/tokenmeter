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
  - CSV Export: [`/api/models.csv`](https://jack36631106.github.io/tokenmeter/api/models.csv)
  - AI Agent Summary: [`/llms.txt`](https://jack36631106.github.io/tokenmeter/llms.txt)
- **Automated IndexNow Search Engine Notification** on every deployment

## Local Development
```bash
npm run fetch-data   # Refresh data/models-snapshot.json from OpenRouter
npm run build        # Build 300+ static pages into dist/
npm run verify       # Verify internal links, basePath prefixes, and JSON-LD
```

## License
MIT License. See [LICENSE](LICENSE).
