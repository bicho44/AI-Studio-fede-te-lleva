import type { Timestamp } from 'firebase/firestore';

export type LangCode = 'es' | 'pt' | 'en';

export interface LocalizedText {
  es: string;
  pt: string;
  en: string;
}

export type ServiceCategory = 'urban' | 'airport' | 'excursion';
export type VehicleTierKey = 'standard' | 'suv4x4' | 'van';
export type PaymentMethod = 'card' | 'mercadopago' | 'cash';
export type PaymentStatus = 'paid' | 'pending_cash';
export type BookingStatus = 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
export type ReviewStatus = 'pending' | 'approved' | 'rejected';
export type PublishStatus = 'published' | 'draft';
export type UserRole = 'customer' | 'admin';

export interface ThemeColors {
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
}

export interface SiteSeoConfig {
  metaTitle: LocalizedText;
  metaDescription: LocalizedText;
  keywords: LocalizedText;
  ogImageUrl: string;
  ogMediaId: string;
}

export interface SiteHeroConfig {
  kicker: LocalizedText;
  headline: LocalizedText;
  subheadline: LocalizedText;
  ctaLabel: LocalizedText;
  imageUrl: string;
  imageMediaId: string;
}

export interface SiteContactConfig {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  hours: LocalizedText;
}

export type DynamicBlockType =
  | 'features'
  | 'faq'
  | 'ctaBanner'
  | 'customBlock'
  | 'splitMedia';

export type HomeBlockKey =
  | 'hero'
  | 'quoter'
  | 'services'
  | 'routes'
  | 'editorial'
  | 'reviews'
  | DynamicBlockType;

export interface HomeBlockConfig {
  id?: string;
  key: HomeBlockKey;
  enabled: boolean;
  order: number;
  tintBg?: boolean;
  eyebrow?: LocalizedText;
  title?: LocalizedText;
  lead?: LocalizedText;
}

export interface FaqItem {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
  active: boolean;
}

export type FeatureIconKey = 'map' | 'shield' | 'clock' | 'snowflake' | 'plane' | 'credit-card';

export interface FeatureItem {
  id: string;
  icon: FeatureIconKey;
  title: LocalizedText;
  description: LocalizedText;
  active: boolean;
}

export interface CtaBannerConfig {
  eyebrow: LocalizedText;
  title: LocalizedText;
  body: LocalizedText;
  buttonLabel: LocalizedText;
  actionType: 'quoter' | 'routes' | 'whatsapp';
}

export interface CustomBlockConfig {
  body: LocalizedText;
}

export interface SplitMediaConfig {
  imageUrl: string;
  imageMediaId: string;
  imageAlt: LocalizedText;
  imagePosition: 'left' | 'right';
  body: LocalizedText;
  buttonLabel: LocalizedText;
}

export interface SiteBlockDocument {
  id: string;
  blockType: DynamicBlockType;
  enabled: boolean;
  faqItems: FaqItem[];
  featureItems: FeatureItem[];
  ctaBanner: CtaBannerConfig;
  customBody: LocalizedText;
  splitMedia: SplitMediaConfig;
  tintBg: boolean;
  updatedAt?: Timestamp | null;
}

export interface ExtraBlocksContent {
  faqItems: FaqItem[];
  featureItems: FeatureItem[];
  ctaBanner: CtaBannerConfig;
  customBlock: CustomBlockConfig;
}

export interface NightTariffConfig {
  enabled: boolean;
  startHour: number;
  endHour: number;
  surchargePercent: number;
  applyCategories: ServiceCategory[];
}

export interface TripExtraConfig {
  id: string;
  label: LocalizedText;
  priceArs: number;
  active: boolean;
}

export interface SiteContent {
  siteName: string;
  logoMediaId: string;
  logoUrl: string;
  logoAlt: string;
  faviconMediaId: string;
  faviconUrl: string;
  theme: ThemeColors;
  seo: SiteSeoConfig;
  hero: SiteHeroConfig;
  contact: SiteContactConfig;
  layout?: HomeBlockConfig[];
  nightTariff?: NightTariffConfig;
  tripExtras?: TripExtraConfig[];
  extraBlocks?: ExtraBlocksContent;
  updatedAt?: Timestamp | null;
}

export interface MediaAsset {
  id: string;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  quality: number;
  aspectPreset: string;
  altText: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CmsSection {
  id: string;
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  sortOrder: number;
  showInNav: boolean;
  status: PublishStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CmsPage {
  id: string;
  sectionId: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  body: LocalizedText;
  category: string;
  tags: string[];
  imageUrl: string;
  imageMediaId: string;
  seoDescription: LocalizedText;
  sortOrder: number;
  status: PublishStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ServiceTier {
  id: string;
  category: ServiceCategory;
  vehicleTier: VehicleTierKey;
  name: LocalizedText;
  description: LocalizedText;
  baseFareArs: number;
  perKmArs: number;
  perMinArs: number;
  maxPassengers: number;
  maxLuggage: number;
  imageUrl: string;
  imageMediaId: string;
  active: boolean;
  sortOrder: number;
  updatedAt?: Timestamp | null;
}

export interface RouteWaypoint {
  id: string;
  label: string;
  address: string;
  lat: number;
  lng: number;
}

export interface FeaturedRoute {
  id: string;
  category: ServiceCategory;
  title: LocalizedText;
  description: LocalizedText;
  originName: string;
  originLat: number;
  originLng: number;
  destinationName: string;
  destinationLat: number;
  destinationLng: number;
  waypoints?: RouteWaypoint[];
  isLoop?: boolean;
  stopMinutes?: number;
  estimatedKm?: number;
  fixedFareArs: number;
  estimatedMin: number;
  imageUrl: string;
  imageMediaId: string;
  active: boolean;
  sortOrder: number;
  updatedAt?: Timestamp | null;
}

export interface BookingPoint {
  address: string;
  lat: number;
  lng: number;
}

export interface FareBreakdown {
  baseArs: number;
  distanceArs: number;
  extrasArs: number;
  nightSurchargeArs?: number;
  nightTariffApplied?: boolean;
  nightTariffPercent?: number;
  totalArs: number;
}

export interface PaymentRecord {
  method: PaymentMethod;
  status: PaymentStatus;
  last4: string;
  brand: string;
  transactionRef: string;
}

export interface Booking {
  id: string;
  userId: string;
  bookingCode: string;
  serviceType: ServiceCategory;
  serviceId: string;
  vehicleName: string;
  origin: BookingPoint;
  destination: BookingPoint;
  waypoints?: BookingPoint[];
  isLoop?: boolean;
  routeTitle?: string;
  distanceKm: number;
  durationMin: number;
  scheduledFor: string;
  passengers: number;
  passengerName: string;
  passengerPhone: string;
  flightNumber: string;
  extras: string[];
  notes: string;
  fareBreakdown: FareBreakdown;
  payment: PaymentRecord;
  status: BookingStatus;
  driverNote: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Review {
  id: string;
  userId: string;
  authorName: string;
  bookingCode: string;
  serviceCategory: ServiceCategory;
  rating: number;
  comment: string;
  language: LangCode;
  status: ReviewStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  blocked: boolean;
  preferredLanguage: LangCode;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RouteMetrics {
  distanceKm: number;
  durationMin: number;
  drivingMin?: number;
  stopMin?: number;
  source: 'routes_api' | 'estimated';
}

export interface QuoteDraft {
  serviceType: ServiceCategory;
  service: ServiceTier;
  origin: BookingPoint;
  destination: BookingPoint;
  waypoints?: BookingPoint[];
  isLoop?: boolean;
  routeTitle?: string;
  distanceKm: number;
  durationMin: number;
  scheduledFor: string;
  extras: string[];
  fareBreakdown: FareBreakdown;
}
