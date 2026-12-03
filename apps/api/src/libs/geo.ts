import { isIP } from 'node:net';
import geoip from 'geoip-lite';
import type { AuthRequest } from './types/auth';

export interface GeoLocation {
  /** ISO country code (KR, UZ, ...) or undefined when unknown */
  country?: string;
  /** "Seoul, South Korea 🇰🇷", "Local network", "Unknown" */
  label: string;
}

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

/** "KR" → 🇰🇷 */
const flag = (code: string): string =>
  String.fromCodePoint(
    ...[...code.toUpperCase()].map((char) => 0x1f1a5 + char.charCodeAt(0)),
  );

/** The visitor's IP: Cloudflare's header if present, else Express (X-Forwarded-For behind Nginx in production). */
const clientIp = (req: AuthRequest): string => {
  const cloudflare = req.headers['cf-connecting-ip'];
  const raw =
    (typeof cloudflare === 'string' && cloudflare) ||
    req.ip ||
    req.socket?.remoteAddress ||
    '';
  // "::ffff:1.2.3.4" → "1.2.3.4"
  return raw.replace(/^::ffff:/, '');
};

const isPrivate = (ip: string): boolean =>
  ip === '::1' ||
  ip.startsWith('127.') ||
  ip.startsWith('10.') ||
  ip.startsWith('192.168.') ||
  /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ||
  /^f[cd]/i.test(ip) ||
  /^fe80:/i.test(ip);

/**
 * Where a request comes from, by IP (offline GeoLite database, no outside service is called).
 * City level when the database knows it, otherwise the country. Never throws.
 */
export const locate = (req: AuthRequest): GeoLocation => {
  try {
    const ip = clientIp(req);
    if (!isIP(ip)) return { label: 'Unknown' };
    if (isPrivate(ip)) return { label: 'Local network' };

    const found = geoip.lookup(ip);
    if (!found?.country) return { label: 'Unknown' };

    const country = found.country;
    const place = [found.city, countryNames.of(country) ?? country]
      .filter(Boolean)
      .join(', ');
    return { country, label: `${place} ${flag(country)}` };
  } catch {
    return { label: 'Unknown' };
  }
};
