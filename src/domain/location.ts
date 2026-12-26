import { COUNTRIES, PROVINCES } from './places';
import type { Point, Proximity } from './types';

type Where = { countryCode: string; provinceCode: string | null };

/** Deterministic na puwesto para hindi magpatong ang pins. Walang kinalaman sa totoong address. */
function jitter(seed: string, center: Point, radius: number): Point {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  const angle = ((h % 360) * Math.PI) / 180;
  const dist = radius * (0.4 + (((h >>> 9) % 600) / 1000));
  return {
    latitude: center.latitude + Math.sin(angle) * dist,
    longitude: center.longitude + Math.cos(angle) * dist,
  };
}

export function proximity(viewer: Where, other: Where): Proximity {
  if (viewer.countryCode !== other.countryCode) return 'abroad';
  return other.provinceCode && viewer.provinceCode === other.provinceCode
    ? 'same_province'
    : 'same_country';
}

/**
 * Ang detalye ng puwesto ay depende sa tumitingin:
 * parehong probinsya -> loob ng probinsya; kung hindi -> antas ng bansa lang.
 */
export function viewOf(viewer: Where, other: Where & { id: string }) {
  const p = proximity(viewer, other);
  const country = COUNTRIES[other.countryCode];
  if (!country) throw new Error(`Unknown country: ${other.countryCode}`);
  const province = other.provinceCode ? PROVINCES[other.provinceCode] : undefined;
  if (p === 'same_province' && province) {
    return { proximity: p, areaLabel: 'Same province', point: jitter(other.id, province.center, 0.35) };
  }
  return {
    proximity: p,
    areaLabel: p === 'abroad' ? country.name : 'Same country',
    point: jitter(other.id, country.center, 1.4),
  };
}
