const RESERVED_SUBDOMAINS = new Set([
  'www',
  'api',
  'admin',
  'mail',
  'app',
  'cdn',
  'static',
]);

/**
 * Returns true when running on a custom agent subdomain like kwesi.xpressdatagh.com.
 */
export function isAgentSubdomainHost(hostname: string): boolean {
  const host = hostname.toLowerCase().split(':')[0];
  if (!host.endsWith('.xpressdatagh.com')) return false;
  const sub = host.slice(0, -'.xpressdatagh.com'.length);
  return Boolean(sub && !sub.includes('.') && !RESERVED_SUBDOMAINS.has(sub));
}
