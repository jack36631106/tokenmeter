import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

async function walkHtml(dir, out = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) await walkHtml(full, out);
    else if (e.isFile() && e.name.endsWith('.html')) out.push(full);
  }
  return out;
}

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const siteConfig = JSON.parse(await fs.readFile(path.join(ROOT, 'config', 'site.json'), 'utf8'));
  const basePath = '/' + String(siteConfig.basePath || '').replace(/^\/+|\/+$/g, '');
  const htmlFiles = await walkHtml(DIST);

  if (htmlFiles.length < 300) {
    throw new Error(`Expected >= 300 HTML files, found ${htmlFiles.length}`);
  }

  const requiredFiles = [
    'sitemap.xml',
    'robots.txt',
    'llms.txt',
    'api/models.json',
    'api/models.csv',
    'api/router-tiers.json',
    'api/kit-manifest.json',
    'docs/index.html',
    '.nojekyll',
    `${siteConfig.indexNowKey}.txt`,
    'assets/style.css',
    'assets/app.js',
    'assets/favicon.svg',
  ];

  for (const rf of requiredFiles) {
    const full = path.join(DIST, rf);
    if (!(await exists(full))) throw new Error(`Missing required file: dist/${rf}`);
    const stat = await fs.stat(full);
    if (rf !== '.nojekyll' && stat.size === 0) throw new Error(`Empty required file: dist/${rf}`);
  }

  const linkRegex = /\b(?:href|src)="([^"]+)"/g;
  const ldRegex = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  const brokenLinks = [];
  const badPrefixes = [];
  let checkedLinks = 0;
  let checkedJsonLd = 0;

  for (const file of htmlFiles) {
    const relFile = path.relative(DIST, file);
    const html = await fs.readFile(file, 'utf8');

    // Verify all internal href/src links
    let match;
    while ((match = linkRegex.exec(html)) !== null) {
      const target = match[1];
      if (
        !target ||
        target.startsWith('#') ||
        target.startsWith('http://') ||
        target.startsWith('https://') ||
        target.startsWith('mailto:') ||
        target.startsWith('data:')
      ) {
        continue;
      }

      if (!target.startsWith(basePath + '/') && target !== basePath) {
        badPrefixes.push(`${relFile} -> ${target}`);
        continue;
      }

      const cleanTarget = target.split('#')[0].split('?')[0];
      const subPath = cleanTarget.slice(basePath.length).replace(/^\/+/, '');
      const localPath = path.join(DIST, subPath);

      let ok = false;
      if (subPath === '' || cleanTarget.endsWith('/')) {
        ok = await exists(path.join(localPath, 'index.html'));
      } else {
        ok = (await exists(localPath)) || (await exists(path.join(localPath, 'index.html')));
      }
      checkedLinks++;
      if (!ok) {
        brokenLinks.push(`${relFile} -> ${target}`);
      }
    }

    // Verify JSON-LD parses cleanly on every page
    let ldMatch;
    while ((ldMatch = ldRegex.exec(html)) !== null) {
      try {
        JSON.parse(ldMatch[1]);
        checkedJsonLd++;
      } catch (err) {
        throw new Error(`Invalid JSON-LD in ${relFile}: ${err.message}`);
      }
    }
  }

  if (badPrefixes.length > 0) {
    throw new Error(`Found ${badPrefixes.length} links missing basePath (${basePath}/):\n` + badPrefixes.slice(0, 10).join('\n'));
  }
  if (brokenLinks.length > 0) {
    throw new Error(`Found ${brokenLinks.length} broken internal links:\n` + brokenLinks.slice(0, 10).join('\n'));
  }

  console.log(
    `[verify-build] OK — ${htmlFiles.length} HTML pages, ${checkedLinks} internal links verified (0 broken), ${checkedJsonLd} JSON-LD blocks valid, all meta/API files present.`
  );
}

main().catch((err) => {
  console.error('[verify-build] FAILED:', err.message);
  process.exit(1);
});
