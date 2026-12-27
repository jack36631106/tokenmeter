import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateMonetizationConfig } from './lib/security.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MONETIZATION_PATH = path.join(ROOT, 'config', 'monetization.json');
const POLICY_PATH = path.join(ROOT, 'config', 'security-policy.json');

function parseArgs(argv) {
  const out = {};
  for (const arg of argv) {
    if (!arg.startsWith('--')) continue;
    const eq = arg.indexOf('=');
    if (eq === -1) continue;
    const k = arg.slice(2, eq).toLowerCase();
    const v = arg.slice(eq + 1).trim();
    out[k] = v;
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (Object.keys(args).length === 0) {
    console.log('Usage: node scripts/set-monetization.mjs --runpod="URL" --vultr="URL" --digitalocean="URL" --hostinger="URL" --prokit="URL" --prokit-price="$19" --adsense="ca-pub-..." --ads-txt="google.com, ..."');
    return;
  }

  const cfg = JSON.parse(await fs.readFile(MONETIZATION_PATH, 'utf8'));
  const policy = JSON.parse(await fs.readFile(POLICY_PATH, 'utf8'));
  let changed = 0;

  for (const partner of ['runpod', 'vultr', 'digitalocean', 'hostinger']) {
    if (args[partner]) {
      cfg.affiliates[partner].url = args[partner];
      cfg.affiliates[partner].isAffiliate = true;
      console.log(`[set-monetization] Bound affiliate link for ${partner}`);
      changed++;
    }
  }
  if (args.prokit !== undefined) {
    cfg.proKit.checkoutUrl = args.prokit;
    console.log(`[set-monetization] Bound Pro Kit checkout URL`);
    changed++;
  }
  if (args['prokit-price']) {
    cfg.proKit.priceDisplay = args['prokit-price'];
    changed++;
  }
  if (args.adsense !== undefined) {
    cfg.ads.adsenseClientId = args.adsense;
    console.log(`[set-monetization] Bound AdSense client ID`);
    changed++;
  }
  if (args['ads-txt'] !== undefined) {
    cfg.ads.adsensePublisherLine = args['ads-txt'];
    changed++;
  }
  if (args.ethicalads !== undefined) {
    cfg.ads.ethicalAdsPublisherId = args.ethicalads;
    changed++;
  }

  if (changed === 0) {
    console.log('[set-monetization] No matching flags found.');
    return;
  }

  // Validate against strict HTTPS & payment/affiliate domain allowlist BEFORE writing
  validateMonetizationConfig(cfg, policy);

  await fs.writeFile(MONETIZATION_PATH, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-site.mjs')], { stdio: 'inherit' });
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'verify-build.mjs')], { stdio: 'inherit' });
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'security-audit.mjs')], { stdio: 'inherit' });
  console.log('[set-monetization] Config validated, site rebuilt, verified & security-audited. Commit and push config/monetization.json to go live!');
}

main().catch((err) => {
  console.error('[set-monetization] Fatal:', err);
  process.exit(1);
});
