import { isIP } from 'node:net';
import { Reader, type AsnResponse, type CityResponse } from 'maxmind';
import type { AuthRequest } from './types/auth';

export interface GeoLocation {
  /** ISO country code (KR, UZ, ...) or undefined when unknown */
  country?: string;
  /** "Gimhae, Gyeongsangnam-do, South Korea 🇰🇷", "Local network", "Unknown" */
  label: string;
  /** The IP belongs to a hosting company / cloud (a server or bot, not a person at home or work). */
  isHosting: boolean;
}

/**
 * Hosting / cloud networks (by the owner name of the IP block).
 * People browse from home, mobile or office networks, not from these.
 * Google and Microsoft are left out on purpose: their offices share the network with their clouds,
 * and a recruiter from there must not be hidden.
 */
const HOSTING_PATTERN =
  /amazon|digitalocean|linode|akamai|ovh|hetzner|vultr|contabo|hostinger|oracle|alibaba|tencent|choopa|leaseweb|scaleway|m247|datacamp|cdn77|hosting|datacenter|data center/i;

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

/** IP databases (DB-IP Lite), loaded and refreshed monthly by GeoService. */
let cityDb: Reader<CityResponse> | null = null;
let asnDb: Reader<AsnResponse> | null = null;

export const setGeoDatabases = (
  city: Reader<CityResponse> | null,
  asn: Reader<AsnResponse> | null,
): void => {
  if (city) cityDb = city;
  if (asn) asnDb = asn;
};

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
 * Where a request comes from, by IP (offline database on the server, no outside service is called).
 * City + province when known, otherwise the country. Never throws.
 */
export const locate = (req: AuthRequest): GeoLocation => {
  const unknown: GeoLocation = { label: 'Unknown', isHosting: false };
  try {
    const ip = clientIp(req);
    if (!isIP(ip)) return unknown;
    if (isPrivate(ip)) return { label: 'Local network', isHosting: false };

    const owner = asnDb?.get(ip)?.autonomous_system_organization ?? '';
    const isHosting = HOSTING_PATTERN.test(owner);

    const found = cityDb?.get(ip);
    const country = found?.country?.iso_code;
    if (!country) return { ...unknown, isHosting };

    const city = found.city?.names?.en;
    const region = found.subdivisions?.[0]?.names?.en;
    const place = [
      city,
      region !== city ? region : undefined,
      countryNames.of(country) ?? country,
    ]
      .filter(Boolean)
      .join(', ');
    return { country, label: `${place} ${flag(country)}`, isHosting };
  } catch {
    return unknown;
  }
};
