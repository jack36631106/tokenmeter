import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const siteConfig = JSON.parse(await fs.readFile(path.join(ROOT, 'config', 'site.json'), 'utf8'));
  const origin = String(siteConfig.siteOrigin).replace(/\/+$/, '');
  const basePath = '/' + String(siteConfig.basePath || '').replace(/^\/+|\/+$/g, '');
  const host = new URL(origin).host;
  const key = siteConfig.indexNowKey;
  const keyLocation = `${origin}${basePath}/${key}.txt`;

  const sitemapPath = path.join(ROOT, 'dist', 'sitemap.xml');
  let sitemapXml;
  try {
    sitemapXml = await fs.readFile(sitemapPath, 'utf8');
  } catch {
    console.warn('[ping-indexnow] dist/sitemap.xml not found, skipping.');
    return;
  }

  const urlList = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).slice(0, 10000);
  if (urlList.length === 0) {
    console.warn('[ping-indexnow] No URLs found in sitemap.xml.');
    return;
  }

  // Wait for live GitHub Pages CDN to expose key file
  let keyReady = false;
  for (let i = 1; i <= 8; i++) {
    try {
      const r = await fetch(keyLocation, { signal: AbortSignal.timeout(8000) });
      if (r.ok) {
        const body = (await r.text()).trim();
        if (body === key) {
          keyReady = true;
          break;
        }
      }
      console.log(`[ping-indexnow] Attempt ${i}/8: key file status ${r.status}, waiting 5s...`);
    } catch (err) {
      console.log(`[ping-indexnow] Attempt ${i}/8: ${err.message}, waiting 5s...`);
    }
    await sleep(5000);
  }

  if (!keyReady) {
    console.warn(`[ping-indexnow] Key file ${keyLocation} not yet live. Skipping IndexNow ping gracefully.`);
    return;
  }

  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host, key, keyLocation, urlList }),
      signal: AbortSignal.timeout(15000),
    });
    console.log(`[ping-indexnow] Submitted ${urlList.length} URLs to IndexNow — HTTP ${res.status} ${res.statusText}`);
  } catch (err) {
    console.warn(`[ping-indexnow] IndexNow submission error (non-fatal): ${err.message}`);
  }
}

main().catch((err) => {
  console.warn('[ping-indexnow] Non-fatal error:', err.message);
});
