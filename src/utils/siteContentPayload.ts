import { serverTimestamp } from 'firebase/firestore';
import {
  DEFAULT_EXTRA_BLOCKS,
  DEFAULT_HOME_LAYOUT,
  DEFAULT_NIGHT_TARIFF,
  DEFAULT_SITE_CONTENT,
  DEFAULT_TRIP_EXTRAS,
} from '../data/defaults';
import type { SiteContent } from '../types';

export function buildSiteContentPayload(
  current: SiteContent,
  overrides: Partial<Omit<SiteContent, 'updatedAt'>>
) {
  return {
    siteName: current.siteName || DEFAULT_SITE_CONTENT.siteName,
    logoMediaId: current.logoMediaId || '',
    logoUrl: current.logoUrl || '',
    logoAlt: current.logoAlt || '',
    faviconMediaId: current.faviconMediaId || '',
    faviconUrl: current.faviconUrl || '',
    theme: current.theme || DEFAULT_SITE_CONTENT.theme,
    seo: current.seo || DEFAULT_SITE_CONTENT.seo,
    hero: current.hero || DEFAULT_SITE_CONTENT.hero,
    contact: current.contact || DEFAULT_SITE_CONTENT.contact,
    layout:
      current.layout && current.layout.length > 0 ? current.layout : DEFAULT_HOME_LAYOUT,
    nightTariff: current.nightTariff ?? DEFAULT_NIGHT_TARIFF,
    tripExtras: current.tripExtras ?? DEFAULT_TRIP_EXTRAS,
    extraBlocks: current.extraBlocks ?? DEFAULT_EXTRA_BLOCKS,
    ...overrides,
    updatedAt: serverTimestamp(),
  };
}
