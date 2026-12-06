import type { Env } from '../index.js';

/** Keep production origins exact; development may use this machine's LAN IP. */
export function isAllowedClientOrigin(origin: string, env: Pick<Env, 'ENVIRONMENT' | 'CLIENT_ORIGIN'>): boolean {
  if (env.CLIENT_ORIGIN === origin) return true;
  if (env.ENVIRONMENT !== 'development' && env.ENVIRONMENT !== 'test') return false;

  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (url.origin !== origin || url.protocol !== 'http:' || url.port !== '5173') return false;

  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host === '[::1]') return true;

  const octets = host.split('.').map(Number);
  if (octets.length !== 4 || octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [first, second] = octets;
  return first === 127 || first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168);
}
