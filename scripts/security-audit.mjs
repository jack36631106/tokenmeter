import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  validateMonetizationConfig,
  validateExternalHttpsUrl,
  computeSriSha384,
} from './lib/security.mjs';
import { SITE_CSS } from './lib/styles.mjs';
import { CLIENT_JS } from './lib/client-js.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SOURCE_ONLY = process.argv.includes('--source-only');

const SECRET_PATTERNS = [
  { name: 'Stripe Live Secret Key', re: /\bsk_live_[A-Za-z0-9]{16,}/ },
  { name: 'Stripe Restricted Live Key', re: /\brk_live_[A-Za-z0-9]{16,}/ },
  { name: 'OpenRouter API Key', re: /\bsk-or-v1-[A-Za-z0-9]{20,}/ },
  { name: 'OpenAI API Key', re: /\bsk-proj-[A-Za-z0-9_-]{20,}/ },
  { name: 'Anthropic API Key', re: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
  { name: 'GitHub Personal Token', re: /\bghp_[A-Za-z0-9]{30,}/ },
  { name: 'GitHub OAuth Token', re: /\bgho_[A-Za-z0-9]{30,}/ },
  { name: 'GitHub Fine-Grained Token', re: /\bgithub_pat_[A-Za-z0-9_]{30,}/ },
  { name: 'AWS Access Key', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Private Key Header', re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ },
  { name: 'URL Embedded Credentials', re: /https?:\/\/[^/\s:@"'`]+:[^/\s:@"'`]+@[A-Za-z0-9.-]+/ },
];

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function walkFiles(dir, out = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) await walkFiles(full, out);
    else if (e.isFile()) out.push(full);
  }
  return out;
}

function getTrackedFiles() {
  try {
    const out = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' });
    return out.split(/\r?\n/).filter(Boolean);
  } catch {
    return [];
  }
}

async function scanTextForSecrets(label, text, findings) {
  for (const p of SECRET_PATTERNS) {
    if (p.re.test(text)) {
      findings.push(`SECRET LEAK [${p.name}] in ${label}`);
    }
  }
}

async function main() {
  const findings = [];
  const [siteConfig, monetization, policy] = await Promise.all([
    fs.readFile(path.join(ROOT, 'config', 'site.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(ROOT, 'config', 'monetization.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(ROOT, 'config', 'security-policy.json'), 'utf8').then(JSON.parse),
  ]);

  // 1) Payment & Affiliate Policy Check
  try {
    validateMonetizationConfig(monetization, policy);
  } catch (err) {
    findings.push(`POLICY VIOLATION: ${err.message}`);
  }

  // 2) Git-tracked Isolation & Secret Scan
  const tracked = getTrackedFiles();
  for (const rel of tracked) {
    if (rel.startsWith('owner-private/') || rel.endsWith('.zip') || rel.endsWith('.sha256')) {
      findings.push(`PRIVATE FILE TRACKED BY GIT: ${rel}`);
    }
    if (/\.(png|jpg|jpeg|webp|ico|woff2?|zip|pdf)$/i.test(rel)) continue;
    const full = path.join(ROOT, rel);
    if (!(await exists(full))) continue;
    const content = await fs.readFile(full, 'utf8');
    // Skip checking this audit script's own pattern definitions
    if (rel === 'scripts/security-audit.mjs') continue;
    await scanTextForSecrets(rel, content, findings);
  }

  let htmlCount = 0;
  let verifiedExtLinks = 0;

  if (!SOURCE_ONLY) {
    if (!(await exists(DIST))) {
      throw new Error('dist/ directory not found. Run `npm run build` before security audit.');
    }

    const expectedCssSri = computeSriSha384(SITE_CSS);
    const expectedJsSri = computeSriSha384(CLIENT_JS);
    const allAllowedDomains = [
      ...(policy.allowedCheckoutDomains || []),
      ...(policy.allowedAffiliateDomains || []),
    ];
    const basePath = '/' + String(siteConfig.basePath || '').replace(/^\/+|\/+$/g, '');
    const expectedAppSrc = `${basePath}/assets/app.js`;

    // Check required security & self-service files
    for (const req of ['.well-known/security.txt', 'security/index.html', 'docs/index.html', 'api/router-tiers.json', 'api/kit-manifest.json']) {
      if (!(await exists(path.join(DIST, req)))) {
        findings.push(`MISSING SECURITY FILE: dist/${req}`);
      }
    }

    // Check no private files leaked into dist/
    const distFiles = await walkFiles(DIST);
    for (const full of distFiles) {
      const rel = path.relative(DIST, full).replace(/\\/g, '/');
      if (rel.includes('owner-private') || rel.endsWith('.zip') || rel.endsWith('.sha256')) {
        findings.push(`PRIVATE ASSET IN DIST: ${rel}`);
      }
      if (/\.(html|js|css|json|csv|txt|xml)$/i.test(rel)) {
        const text = await fs.readFile(full, 'utf8');
        await scanTextForSecrets(`dist/${rel}`, text, findings);
      }
    }

    // Check CSV formula injection safety
    const csvPath = path.join(DIST, 'api', 'models.csv');
    if (await exists(csvPath)) {
      const csvText = await fs.readFile(csvPath, 'utf8');
      const lines = csvText.split(/\r?\n/).slice(1).filter(Boolean);
      for (let i = 0; i < lines.length; i++) {
        // Detect unquoted or quoted leading formula trigger =, +, @ (not numeric negatives)
        if (/^(?:[^,]*,)*"?[=+@]/.test(lines[i])) {
          findings.push(`CSV FORMULA RISK at dist/api/models.csv line ${i + 2}`);
          break;
        }
      }
    }

    // Check every HTML page in dist/
    const htmlFiles = distFiles.filter((f) => f.endsWith('.html'));
    htmlCount = htmlFiles.length;

    const scriptTagRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    const inlineEventRe = /\s+on(?:click|load|error|mouseover|focus|submit|change|input|keyup|keydown)\s*=/i;
    const jsUriRe = /(?:href|src)\s*=\s*["']\s*javascript:/i;
    const extVerifiedRe = /<a\b[^>]*data-verified-external="1"[^>]*>/gi;

    for (const full of htmlFiles) {
      const rel = path.relative(DIST, full).replace(/\\/g, '/');
      const html = await fs.readFile(full, 'utf8');

      if (!html.includes('<meta http-equiv="Content-Security-Policy"')) {
        findings.push(`MISSING CSP META: ${rel}`);
      }
      if (!html.includes(`integrity="${expectedCssSri}"`)) {
        findings.push(`MISSING OR MISMATCHED CSS SRI: ${rel}`);
      }
      if (!html.includes(`integrity="${expectedJsSri}"`)) {
        findings.push(`MISSING OR MISMATCHED JS SRI: ${rel}`);
      }
      if (inlineEventRe.test(html)) {
        findings.push(`INLINE EVENT HANDLER DETECTED: ${rel}`);
      }
      if (jsUriRe.test(html)) {
        findings.push(`JAVASCRIPT URI DETECTED: ${rel}`);
      }

      // Inspect every <script> tag
      let m;
      while ((m = scriptTagRe.exec(html)) !== null) {
        const attrs = m[1] || '';
        const body = (m[2] || '').trim();
        const typeMatch = attrs.match(/\btype="([^"]+)"/i);
        const srcMatch = attrs.match(/\bsrc="([^"]+)"/i);
        const scriptType = (typeMatch ? typeMatch[1] : '').toLowerCase();

        if (srcMatch) {
          const src = srcMatch[1];
          const okSrc =
            src === expectedAppSrc ||
            src.startsWith('https://pagead2.googlesyndication.com/') ||
            src.startsWith('https://media.ethicalads.io/');
          if (!okSrc) {
            findings.push(`UNAPPROVED SCRIPT SRC in ${rel}: ${src}`);
          }
          continue;
        }

        if (scriptType === 'application/ld+json' || scriptType === 'application/json') {
          try {
            JSON.parse(body);
          } catch {
            findings.push(`INVALID JSON DATA BLOCK in ${rel}`);
          }
        } else if (body.length > 0) {
          findings.push(`INLINE EXECUTABLE SCRIPT BLOCK FORBIDDEN in ${rel}`);
        }
      }

      // Inspect every verified external link (payment/affiliate)
      let vm;
      while ((vm = extVerifiedRe.exec(html)) !== null) {
        const tag = vm[0];
        const hrefMatch = tag.match(/\bhref="([^"]+)"/i);
        if (!hrefMatch) continue;
        try {
          validateExternalHttpsUrl(hrefMatch[1], allAllowedDomains, `${rel} external link`);
          verifiedExtLinks++;
        } catch (err) {
          findings.push(err.message);
        }
      }
    }
  }

  if (findings.length > 0) {
    console.error(`[security-audit] FAILED with ${findings.length} finding(s):`);
    for (const f of findings.slice(0, 25)) console.error(`  - ${f}`);
    process.exit(1);
  }

  if (SOURCE_ONLY) {
    console.log(
      `[security-audit] OK (source-only) — ${tracked.length} tracked files scanned, payment/affiliate policy valid, 0 secrets leaked, 0 private files tracked.`
    );
  } else {
    console.log(
      `[security-audit] OK — ${tracked.length} tracked files, ${htmlCount} HTML pages passed CSP + SHA-384 SRI + zero-inline-JS, ${verifiedExtLinks} payment/affiliate links verified, 0 secrets/injection risks.`
    );
  }
}

main().catch((err) => {
  console.error('[security-audit] Fatal:', err.message);
  process.exit(1);
});
