import type {
  BookingPoint,
  CmsPage,
  FareBreakdown,
  LangCode,
  NightTariffConfig,
  ServiceCategory,
  ServiceTier,
  SiteContent,
  ThemeColors,
  TripExtraConfig,
} from '../types';
import { DEFAULT_NIGHT_TARIFF, DEFAULT_TRIP_EXTRAS } from '../data/defaults';
import { getLocalized } from '../data/i18n';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : '0F4C81';
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function shadeHex(hex: string, factor: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r * factor, g * factor, b * factor);
}

function getContrastInk(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return lum > 0.42 ? '#16222E' : '#FFFFFF';
}

export function applyDynamicTheme(theme: ThemeColors): void {
  const root = document.documentElement;
  const p = /^#[0-9a-fA-F]{6}$/.test(theme.primaryHex) ? theme.primaryHex : '#0F4C81';
  const s = /^#[0-9a-fA-F]{6}$/.test(theme.secondaryHex) ? theme.secondaryHex : '#2D5A4C';
  const a = /^#[0-9a-fA-F]{6}$/.test(theme.accentHex) ? theme.accentHex : '#C86419';

  const pRgb = hexToRgb(p);
  const sRgb = hexToRgb(s);
  const aRgb = hexToRgb(a);

  root.style.setProperty('--ftl-primary', p);
  root.style.setProperty('--ftl-primary-hover', shadeHex(p, 0.84));
  root.style.setProperty('--ftl-primary-soft', `rgba(${pRgb.r}, ${pRgb.g}, ${pRgb.b}, 0.09)`);
  root.style.setProperty('--ftl-on-primary', getContrastInk(p));

  root.style.setProperty('--ftl-secondary', s);
  root.style.setProperty('--ftl-secondary-hover', shadeHex(s, 0.84));
  root.style.setProperty('--ftl-secondary-soft', `rgba(${sRgb.r}, ${sRgb.g}, ${sRgb.b}, 0.1)`);
  root.style.setProperty('--ftl-on-secondary', getContrastInk(s));

  root.style.setProperty('--ftl-accent', a);
  root.style.setProperty('--ftl-accent-hover', shadeHex(a, 0.84));
  root.style.setProperty('--ftl-accent-soft', `rgba(${aRgb.r}, ${aRgb.g}, ${aRgb.b}, 0.11)`);
  root.style.setProperty('--ftl-on-accent', getContrastInk(a));
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyDynamicSeoAndFavicon(
  site: SiteContent,
  lang: LangCode,
  resolveMedia: (mediaId: string, fallbackUrl: string) => string,
  activePage?: CmsPage | null
): void {
  const baseTitle = getLocalized(site.seo.metaTitle, lang) || site.siteName;
  const pageTitle = activePage ? `${getLocalized(activePage.title, lang)} · ${site.siteName}` : baseTitle;
  const desc = activePage
    ? getLocalized(activePage.seoDescription, lang) || getLocalized(activePage.excerpt, lang)
    : getLocalized(site.seo.metaDescription, lang);
  const keywords = getLocalized(site.seo.keywords, lang);
  const ogImg = activePage
    ? resolveMedia(activePage.imageMediaId, activePage.imageUrl)
    : resolveMedia(site.seo.ogMediaId, site.seo.ogImageUrl);

  document.documentElement.lang = lang;
  document.title = pageTitle;
  upsertMeta('name', 'description', desc);
  if (keywords) upsertMeta('name', 'keywords', keywords);
  upsertMeta('property', 'og:title', pageTitle);
  upsertMeta('property', 'og:description', desc);
  if (ogImg) upsertMeta('property', 'og:image', ogImg);

  const faviconHref = resolveMedia(site.faviconMediaId, site.faviconUrl);
  if (faviconHref) {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = faviconHref;
  }
}

export function formatArs(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 76);
}

function haversineRoadSegment(aPt: BookingPoint, bPt: BookingPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(bPt.lat - aPt.lat);
  const dLng = toRad(bPt.lng - aPt.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(aPt.lat)) *
      Math.cos(toRad(bPt.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c * 1.34;
}

export function estimateFallbackRoadMetrics(
  origin: BookingPoint,
  destination: BookingPoint
): { distanceKm: number; durationMin: number } {
  const roadKm = Math.max(1.8, Number(haversineRoadSegment(origin, destination).toFixed(1)));
  const durationMin = Math.max(6, Math.round((roadKm / 34) * 60 + 4));
  return { distanceKm: roadKm, durationMin };
}

export function estimateFallbackMultiStopMetrics(
  points: BookingPoint[],
  stopMinutes = 0
): { distanceKm: number; durationMin: number; drivingMin: number; stopMin: number } {
  if (points.length < 2) {
    return {
      distanceKm: 1.8,
      durationMin: 6 + Math.max(0, stopMinutes),
      drivingMin: 6,
      stopMin: Math.max(0, stopMinutes),
    };
  }
  let totalKm = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    totalKm += haversineRoadSegment(points[i], points[i + 1]);
  }
  const distanceKm = Math.max(1.8, Number(totalKm.toFixed(1)));
  const drivingMin = Math.max(6, Math.round((distanceKm / 34) * 60 + 4));
  const cleanStopMin = Math.max(0, Math.round(stopMinutes));
  return {
    distanceKm,
    durationMin: drivingMin + cleanStopMin,
    drivingMin,
    stopMin: cleanStopMin,
  };
}

export interface NightTariffStatus {
  enabled: boolean;
  isNightWindow: boolean;
  applies: boolean;
  localHour: number;
  localTimeLabel: string;
  windowLabel: string;
  surchargePercent: number;
}

export function formatHourLabel(hour: number): string {
  const clamped = Math.max(0, Math.min(23, Math.floor(hour)));
  return `${String(clamped).padStart(2, '0')}:00`;
}

export function getBarilocheNightTariffStatus(
  scheduledFor: string,
  category: ServiceCategory,
  rawConfig?: NightTariffConfig
): NightTariffStatus {
  const cfg = rawConfig ?? DEFAULT_NIGHT_TARIFF;
  const startHour = Math.max(0, Math.min(23, Math.floor(cfg.startHour)));
  const endHour = Math.max(0, Math.min(23, Math.floor(cfg.endHour)));
  const surchargePercent = Math.max(0, Math.min(150, Number(cfg.surchargePercent) || 0));
  const windowLabel = `${formatHourLabel(startHour)}–${formatHourLabel(endHour)}`;

  let localHour = 12;
  let localTimeLabel = '12:00';

  if (!scheduledFor || scheduledFor === 'now') {
    try {
      const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'America/Argentina/Buenos_Aires',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const formatted = formatter.format(new Date()); // e.g. "23:14"
      const [hStr, mStr] = formatted.split(':');
      const parsedH = parseInt(hStr, 10);
      localHour = Number.isNaN(parsedH) ? new Date().getHours() : parsedH % 24;
      localTimeLabel = `${String(localHour).padStart(2, '0')}:${mStr || '00'}`;
    } catch {
      const now = new Date();
      localHour = now.getHours();
      localTimeLabel = `${String(localHour).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    }
  } else {
    const match = scheduledFor.match(/T(\d{2}):(\d{2})/);
    if (match) {
      localHour = parseInt(match[1], 10) % 24;
      localTimeLabel = `${String(localHour).padStart(2, '0')}:${match[2]}`;
    } else {
      const parsed = new Date(scheduledFor);
      if (!Number.isNaN(parsed.getTime())) {
        localHour = parsed.getHours();
        localTimeLabel = `${String(localHour).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`;
      }
    }
  }

  let isNightWindow = false;
  if (startHour === endHour) {
    isNightWindow = true;
  } else if (startHour > endHour) {
    // Overnight window, e.g. 22:00 to 06:00
    isNightWindow = localHour >= startHour || localHour < endHour;
  } else {
    // Same-day window, e.g. 00:00 to 06:00
    isNightWindow = localHour >= startHour && localHour < endHour;
  }

  const categoryMatches = Array.isArray(cfg.applyCategories)
    ? cfg.applyCategories.includes(category)
    : true;
  const applies = Boolean(cfg.enabled && isNightWindow && categoryMatches && surchargePercent > 0);

  return {
    enabled: Boolean(cfg.enabled),
    isNightWindow,
    applies,
    localHour,
    localTimeLabel,
    windowLabel,
    surchargePercent,
  };
}

export function calculateFare(
  service: ServiceTier,
  distanceKm: number,
  durationMin: number,
  selectedExtras: string[],
  fixedFareArs?: number,
  nightTariff?: { apply: boolean; surchargePercent: number },
  availableExtras?: TripExtraConfig[]
): FareBreakdown {
  const extrasCatalog = availableExtras ?? DEFAULT_TRIP_EXTRAS;
  const extrasArs = selectedExtras.reduce((sum, extraId) => {
    const found = extrasCatalog.find((item) => item.id === extraId && item.active !== false);
    return sum + (found ? found.priceArs : 0);
  }, 0);

  let baseArs = 0;
  let distanceArs = 0;

  if (fixedFareArs && fixedFareArs > 0) {
    const tierFactor =
      service.vehicleTier === 'standard' ? 1 : service.vehicleTier === 'suv4x4' ? 1.2 : 1.48;
    baseArs = Math.round((fixedFareArs * tierFactor) / 100) * 100;
    distanceArs = 0;
  } else {
    baseArs = Math.round(service.baseFareArs);
    distanceArs =
      Math.round((distanceKm * service.perKmArs + durationMin * service.perMinArs) / 100) * 100;
  }

  const subtotal = baseArs + distanceArs + extrasArs;
  const nightApplied = Boolean(nightTariff?.apply && (nightTariff?.surchargePercent ?? 0) > 0);
  const nightPct = nightApplied ? Math.round(nightTariff!.surchargePercent) : 0;
  const nightSurchargeArs = nightApplied
    ? Math.round(((subtotal * nightPct) / 100) / 100) * 100
    : 0;

  return {
    baseArs,
    distanceArs,
    extrasArs,
    nightSurchargeArs,
    nightTariffApplied: nightApplied,
    nightTariffPercent: nightPct,
    totalArs: subtotal + nightSurchargeArs,
  };
}

export function generateBookingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `FTL-${suffix}`;
}

export function validateLuhn(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = parseInt(digits[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function detectCardBrand(cardNumber: string): string {
  const digits = cardNumber.replace(/\D/g, '');
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'American Express';
  if (/^589562/.test(digits)) return 'Naranja X';
  return 'Tarjeta';
}
