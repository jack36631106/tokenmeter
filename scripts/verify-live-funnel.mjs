import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchWithRetry(url, checkFn, label, maxAttempts = 6) {
  let lastErr = '';
  for (let i = 1; i <= maxAttempts; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'TokenMeter-LiveFunnelMonitor/1.0' },
        signal: AbortSignal.timeout(12000),
      });
      const text = await res.text();
      if (!res.ok) {
        lastErr = `HTTP ${res.status}`;
      } else {
        const problem = checkFn(text);
        if (!problem) {
          console.log(`[verify-live-funnel] OK — ${label} (${url})`);
          return true;
        }
        lastErr = problem;
      }
    } catch (err) {
      lastErr = err.message;
    }
    if (i < maxAttempts) {
      console.log(`[verify-live-funnel] Retry ${i}/${maxAttempts - 1} for ${label}: ${lastErr}`);
      await sleep(4000);
    }
  }
  throw new Error(`[verify-live-funnel] FAILED ${label} (${url}): ${lastErr}`);
}

async function main() {
  const siteConfig = JSON.parse(await fs.readFile(path.join(ROOT, 'config', 'site.json'), 'utf8'));
  const monetization = JSON.parse(await fs.readFile(path.join(ROOT, 'config', 'monetization.json'), 'utf8'));
  const origin = String(siteConfig.siteOrigin).replace(/\/+$/, '');
  const basePath = '/' + String(siteConfig.basePath || '').replace(/^\/+|\/+$/g, '');
  const base = `${origin}${basePath}`;
  const checkoutUrl = String(monetization?.proKit?.checkoutUrl || '').trim();

  await fetchWithRetry(`${base}/`, (body) => {
    if (!body.includes('Content-Security-Policy')) return 'missing CSP meta tag';
    if (checkoutUrl && !body.includes(checkoutUrl)) return 'missing live checkout URL on homepage';
    return null;
  }, 'Homepage + CSP + Checkout');

  await fetchWithRetry(`${base}/pro-kit/`, (body) => {
    if (checkoutUrl && !body.includes(checkoutUrl)) return 'missing live checkout URL on /pro-kit/';
    if (checkoutUrl && !body.includes('data-verified-external="1"')) return 'missing verified-external guard attribute';
    return null;
  }, 'Pro Kit Conversion Page');

  await fetchWithRetry(`${base}/api/router-tiers.json`, (body) => {
    const data = JSON.parse(body);
    if (!data || Number(data.totalModels || 0) < 50) return `unexpected totalModels=${data?.totalModels}`;
    return null;
  }, 'Daily Cloud Routing Tiers API');

  await fetchWithRetry(`${base}/docs/`, (body) => {
    if (!body.includes('TokenMeter FinOps Pro Kit Documentation')) return 'unexpected /docs/ body';
    return null;
  }, '24/7 Self-Service Docs Portal');

  // External checkout health check (warn-only so temporary third-party downtime never breaks Pages deploy)
  if (checkoutUrl) {
    try {
      const res = await fetch(checkoutUrl, {
        headers: { 'User-Agent': 'TokenMeter-LiveFunnelMonitor/1.0' },
        redirect: 'follow',
        signal: AbortSignal.timeout(12000),
      });
      if (res.ok) {
        console.log(`[verify-live-funnel] OK — External Checkout HTTP ${res.status} (${checkoutUrl})`);
      } else {
        console.warn(`[verify-live-funnel] WARNING — External Checkout returned HTTP ${res.status} (${checkoutUrl})`);
      }
    } catch (err) {
      console.warn(`[verify-live-funnel] WARNING — External Checkout unreachable: ${err.message}`);
    }
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
