import crypto from 'node:crypto';

const IPV4_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const ADSENSE_RE = /^ca-pub-\d{16}$/;
const ETHICAL_ADS_RE = /^[a-z0-9-]{2,40}$/;
const CONTROL_OR_WS_RE = /[\x00-\x20\x7F]/;

export function hostMatchesAllowlist(hostname, allowedDomains = []) {
  const host = String(hostname || '').toLowerCase().replace(/\.$/, '');
  if (!host) return false;
  if (host === 'localhost' || host.endsWith('.local')) return false;
  if (IPV4_RE.test(host) || host.includes(':')) return false;
  if (host.split('.').some((label) => label.startsWith('xn--'))) return false;

  return allowedDomains.some((rawDomain) => {
    const domain = String(rawDomain || '').toLowerCase().replace(/^\.+|\.+$/g, '');
    if (!domain) return false;
    return host === domain || host.endsWith('.' + domain);
  });
}

export function validateExternalHttpsUrl(rawUrl, allowedDomains, label = 'external URL') {
  const value = String(rawUrl ?? '').trim();
  if (!value) {
    throw new Error(`[security] ${label} cannot be empty.`);
  }
  if (value.length > 512) {
    throw new Error(`[security] ${label} exceeds maximum length of 512 characters.`);
  }
  if (CONTROL_OR_WS_RE.test(value)) {
    throw new Error(`[security] ${label} contains disallowed whitespace or control characters.`);
  }

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`[security] ${label} is not a valid URL: ${value}`);
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(`[security] ${label} must use HTTPS (got ${parsed.protocol}): ${value}`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(`[security] ${label} must not contain embedded credentials.`);
  }
  if (!hostMatchesAllowlist(parsed.hostname, allowedDomains)) {
    throw new Error(
      `[security] ${label} host "${parsed.hostname}" is not in the approved domain allowlist (${allowedDomains.join(', ')}).`
    );
  }
  return parsed.toString();
}

export function validateMonetizationConfig(monetization, policy) {
  const checkoutDomains = policy?.allowedCheckoutDomains || [];
  const affiliateDomains = policy?.allowedAffiliateDomains || [];

  const affiliates = monetization?.affiliates || {};
  for (const [key, entry] of Object.entries(affiliates)) {
    if (!entry || !entry.url) continue;
    validateExternalHttpsUrl(entry.url, affiliateDomains, `affiliates.${key}.url`);
  }

  const checkoutUrl = String(monetization?.proKit?.checkoutUrl || '').trim();
  if (checkoutUrl) {
    validateExternalHttpsUrl(checkoutUrl, checkoutDomains, 'proKit.checkoutUrl');
  }

  const adsenseId = String(monetization?.ads?.adsenseClientId || '').trim();
  if (adsenseId && !ADSENSE_RE.test(adsenseId)) {
    throw new Error(`[security] ads.adsenseClientId must match ca-pub-<16 digits> (got "${adsenseId}").`);
  }

  const ethicalId = String(monetization?.ads?.ethicalAdsPublisherId || '').trim();
  if (ethicalId && !ETHICAL_ADS_RE.test(ethicalId)) {
    throw new Error(`[security] ads.ethicalAdsPublisherId contains invalid characters (got "${ethicalId}").`);
  }

  return true;
}

export function computeSriSha384(content) {
  const hash = crypto.createHash('sha384').update(String(content), 'utf8').digest('base64');
  return `sha384-${hash}`;
}

export function buildCspPolicy(monetization) {
  const scriptSrc = ["'self'"];
  const connectSrc = ["'self'"];
  const imgSrc = ["'self'", 'data:'];
  const frameSrc = [];

  const adsenseId = String(monetization?.ads?.adsenseClientId || '').trim();
  if (adsenseId && ADSENSE_RE.test(adsenseId)) {
    scriptSrc.push('https://pagead2.googlesyndication.com', 'https://googleads.g.doubleclick.net');
    connectSrc.push('https://pagead2.googlesyndication.com', 'https://googleads.g.doubleclick.net');
    imgSrc.push('https://pagead2.googlesyndication.com', 'https://googleads.g.doubleclick.net');
    frameSrc.push('https://googleads.g.doubleclick.net', 'https://tpc.googlesyndication.com');
  }

  const ethicalId = String(monetization?.ads?.ethicalAdsPublisherId || '').trim();
  if (ethicalId && ETHICAL_ADS_RE.test(ethicalId)) {
    scriptSrc.push('https://media.ethicalads.io');
    connectSrc.push('https://server.ethicalads.io');
    imgSrc.push('https://server.ethicalads.io', 'https://media.ethicalads.io');
  }

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSrc.join(' ')}`,
    "font-src 'self'",
    `connect-src ${connectSrc.join(' ')}`,
    ...(frameSrc.length ? [`frame-src ${frameSrc.join(' ')}`] : ["frame-src 'none'"]),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
    'upgrade-insecure-requests',
  ];
  return directives.join('; ');
}
