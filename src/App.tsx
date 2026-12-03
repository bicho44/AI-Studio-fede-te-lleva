import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Clock,
  Globe,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Phone,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BarilocheQuoterMap } from './components/BarilocheQuoterMap';
import { CheckoutModal } from './components/CheckoutModal';
import { MyTripsDrawer } from './components/MyTripsDrawer';
import { EditorialSections } from './components/EditorialSections';
import { ReviewsSection } from './components/ReviewsSection';
import {
  CtaBannerSection,
  CustomContentSection,
  FaqSection,
  FeaturesSection,
  SplitMediaSection,
} from './components/SiteExtraBlocks';
import { AdminPanel } from './components/AdminPanel';
import { SmartImage } from './components/SmartImage';
import { BARILOCHE_LANDMARKS, DEFAULT_HOME_LAYOUT } from './data/defaults';
import { getLocalized } from './data/i18n';
import { formatArs } from './utils/themeAndSeo';
import type {
  BookingPoint,
  FeaturedRoute,
  HomeBlockConfig,
  LangCode,
  QuoteDraft,
  ServiceCategory,
} from './types';

const GMP_QUOTA_DOCS_URL =
  'https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors';

const AppShell: React.FC = () => {
  const {
    lang,
    setLang,
    t,
    currentPath,
    navigate,
    user,
    userProfile,
    dbLoading,
    isAdmin,
    loginWithGoogle,
    logout,
    siteContent,
    resolveMediaUrl,
    services,
    routes,
    sections,
    pages,
    siteBlocksMap,
    quotaExceeded,
    dismissQuotaBanner,
    activeEditorialPage,
    setActiveEditorialPage,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>('airport');
  const [origin, setOrigin] = useState<BookingPoint>(BARILOCHE_LANDMARKS[1].point);
  const [destination, setDestination] = useState<BookingPoint>(BARILOCHE_LANDMARKS[0].point);
  const [waypoints, setWaypoints] = useState<BookingPoint[]>([]);
  const [isLoop, setIsLoop] = useState(false);
  const [activeCircuit, setActiveCircuit] = useState<FeaturedRoute | null>(null);
  const [circuitStopMinutes, setCircuitStopMinutes] = useState(0);
  const [activeFixedFareArs, setActiveFixedFareArs] = useState<number | undefined>(28500);
  const [selectedEditorialSlug, setSelectedEditorialSlug] = useState<string | null>(null);

  const [checkoutDraft, setCheckoutDraft] = useState<QuoteDraft | null>(null);
  const [tripsOpen, setTripsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdminRoute = currentPath === '/admin' || currentPath.startsWith('/admin/');
  const isAreaRoute = currentPath.startsWith('/area/');

  // Sync URL /area/:sectionSlug/:pageSlug with activeEditorialPage
  useEffect(() => {
    if (!isAreaRoute) {
      if (activeEditorialPage) setActiveEditorialPage(null);
      return;
    }
    const parts = currentPath.split('/').filter(Boolean); // ['area', sectionSlug, pageSlug?]
    if (parts.length >= 3) {
      const sectionSlug = parts[1];
      const pageSlug = parts[2];
      const matchedSection = sections.find((s) => s.slug === sectionSlug);
      const matchedPage = pages.find(
        (p) =>
          p.slug === pageSlug &&
          (!matchedSection || p.sectionId === matchedSection.id) &&
          (isAdmin || p.status === 'published')
      );
      if (matchedPage) {
        setActiveEditorialPage(matchedPage);
      }
    }
  }, [currentPath, isAreaRoute, sections, pages, isAdmin, activeEditorialPage, setActiveEditorialPage]);

  const activeServices = useMemo(
    () => services.filter((s) => s.active).sort((a, b) => a.sortOrder - b.sortOrder),
    [services]
  );

  const activeRoutes = useMemo(
    () => routes.filter((r) => r.active).sort((a, b) => a.sortOrder - b.sortOrder),
    [routes]
  );

  const orderedLayout = useMemo<HomeBlockConfig[]>(() => {
    const source =
      siteContent.layout && siteContent.layout.length > 0
        ? siteContent.layout
        : DEFAULT_HOME_LAYOUT;
    return [...source].filter((b) => b.enabled).sort((a, b) => a.order - b.order);
  }, [siteContent.layout]);

  const enabledBlockIds = useMemo(
    () => new Set(orderedLayout.map((b) => b.key)),
    [orderedLayout]
  );

  const firstFaqAnchor = useMemo(() => {
    const firstFaq = orderedLayout.find((b) => b.key === 'faq');
    if (!firstFaq) return 'preguntas';
    const bid = firstFaq.id || firstFaq.key;
    return bid === 'faq' ? 'preguntas' : bid;
  }, [orderedLayout]);

  const navCmsSections = useMemo(
    () =>
      sections
        .filter((s) => s.status === 'published' && s.showInNav)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [sections]
  );

  const scrollToSection = useCallback(
    (sectionId: string) => {
      setMobileMenuOpen(false);
      if (currentPath !== '/') {
        setActiveEditorialPage(null);
        navigate('/');
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
        return;
      }
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    },
    [currentPath, navigate, setActiveEditorialPage]
  );

  const jumpToEditorialSection = useCallback(
    (sectionSlug: string) => {
      setSelectedEditorialSlug(sectionSlug);
      scrollToSection('contenidos');
    },
    [scrollToSection]
  );

  const handleClearCircuit = useCallback(() => {
    setActiveCircuit(null);
    setWaypoints([]);
    setIsLoop(false);
    setCircuitStopMinutes(0);
    setActiveFixedFareArs(undefined);
  }, []);

  const handleApplyPresetRoute = useCallback(
    (rt: FeaturedRoute) => {
      setSelectedCategory(rt.category);
      setOrigin({
        address: rt.originName,
        lat: rt.originLat,
        lng: rt.originLng,
      });
      setDestination({
        address: rt.destinationName,
        lat: rt.destinationLat,
        lng: rt.destinationLng,
      });
      const routeWaypoints = (rt.waypoints || []).map((wp) => ({
        address: wp.address || wp.label,
        lat: wp.lat,
        lng: wp.lng,
      }));
      const isCircuitRoute = Boolean(rt.isLoop || routeWaypoints.length > 0);
      setWaypoints(routeWaypoints);
      setIsLoop(Boolean(rt.isLoop));
      setActiveCircuit(isCircuitRoute ? rt : null);
      setCircuitStopMinutes(rt.stopMinutes ?? 0);
      setActiveFixedFareArs(rt.fixedFareArs > 0 ? rt.fixedFareArs : undefined);
      scrollToSection('cotizador');
    },
    [scrollToSection]
  );

  const handleRepeatTrip = useCallback(
    (
      ptOrigin: BookingPoint,
      ptDest: BookingPoint,
      category: ServiceCategory,
      tripWaypoints?: BookingPoint[],
      tripIsLoop?: boolean
    ) => {
      setSelectedCategory(category);
      setOrigin(ptOrigin);
      setDestination(ptDest);
      setWaypoints(tripWaypoints || []);
      setIsLoop(Boolean(tripIsLoop));
      setActiveCircuit(null);
      setCircuitStopMinutes(0);
      setActiveFixedFareArs(undefined);
      scrollToSection('cotizador');
    },
    [scrollToSection]
  );

  const handleQuoteServiceCategory = useCallback(
    (category: ServiceCategory) => {
      setSelectedCategory(category);
      setActiveFixedFareArs(undefined);
      scrollToSection('cotizador');
    },
    [scrollToSection]
  );

  // Full standalone CMS Backoffice when on /admin or /admin/* (zero public header/footer!)
  if (isAdminRoute) {
    return <AdminPanel />;
  }

  const logoSrc = resolveMediaUrl(siteContent.logoMediaId, siteContent.logoUrl);
  const heroSrc = resolveMediaUrl(siteContent.hero.imageMediaId, siteContent.hero.imageUrl);

  // Build dynamic header navigation links from active blocks + published CMS sections (max 5 clean links)
  const dynamicNavItems: { key: string; label: string; onClick: () => void }[] = [];
  if (enabledBlockIds.has('services')) {
    dynamicNavItems.push({
      key: 'services',
      label: t.nav.services,
      onClick: () => scrollToSection('servicios'),
    });
  }
  if (enabledBlockIds.has('quoter')) {
    dynamicNavItems.push({
      key: 'quoter',
      label: t.nav.quoter,
      onClick: () => scrollToSection('cotizador'),
    });
  }
  if (enabledBlockIds.has('editorial')) {
    if (navCmsSections.length > 0 && navCmsSections.length <= 2) {
      navCmsSections.forEach((sec) => {
        dynamicNavItems.push({
          key: `sec-${sec.id}`,
          label: getLocalized(sec.title, lang),
          onClick: () => jumpToEditorialSection(sec.slug),
        });
      });
    } else {
      dynamicNavItems.push({
        key: 'editorial',
        label: t.nav.editorial,
        onClick: () => scrollToSection('contenidos'),
      });
    }
  }
  if (enabledBlockIds.has('faq') && dynamicNavItems.length < 5) {
    dynamicNavItems.push({
      key: 'faq',
      label: 'FAQ',
      onClick: () => scrollToSection(firstFaqAnchor),
    });
  }
  if (enabledBlockIds.has('reviews') && dynamicNavItems.length < 5) {
    dynamicNavItems.push({
      key: 'reviews',
      label: t.nav.reviews,
      onClick: () => scrollToSection('opiniones'),
    });
  }
  if (dynamicNavItems.length < 5) {
    dynamicNavItems.push({
      key: 'trips',
      label: t.nav.myTrips,
      onClick: () => {
        setMobileMenuOpen(false);
        setTripsOpen(true);
      },
    });
  }

  const renderBlock = (block: HomeBlockConfig) => {
    switch (block.key) {
      case 'hero':
        return (
          <section key="hero" className="ftl-hero">
            <div className="ftl-container">
              <div className="ftl-hero__utility-bar">
                <span className="ftl-hero__kicker">
                  {getLocalized(siteContent.hero.kicker, lang)}
                </span>

                <div className="ftl-hero__utility-controls">
                  <div className="ftl-lang-switch" role="group" aria-label="Idioma">
                    <Globe size={14} aria-hidden="true" />
                    {(['es', 'pt', 'en'] as LangCode[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        className={`ftl-lang-switch__btn${
                          lang === code ? ' ftl-lang-switch__btn--active' : ''
                        }`}
                        onClick={() => setLang(code)}
                      >
                        {code.toUpperCase()}
                      </button>
                    ))}
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      className="ftl-utility-link ftl-utility-link--accent"
                      onClick={() => navigate('/admin')}
                    >
                      <Shield size={14} aria-hidden="true" />
                      <span>{t.nav.admin}</span>
                    </button>
                  )}

                  {user ? (
                    <button
                      type="button"
                      className="ftl-utility-link"
                      onClick={() => void logout()}
                      title={user.email || ''}
                    >
                      <LogOut size={14} aria-hidden="true" />
                      <span>
                        {(userProfile?.displayName || user.displayName || '').split(' ')[0]} ·{' '}
                        {t.nav.signOut}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="ftl-utility-link"
                      onClick={() => void loginWithGoogle()}
                    >
                      <LogIn size={14} aria-hidden="true" />
                      <span>{t.nav.signIn}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="ftl-hero__grid">
                <div className="ftl-hero__copy">
                  <h1 className="ftl-hero__title">
                    {getLocalized(siteContent.hero.headline, lang)}
                  </h1>
                  <p className="ftl-hero__lead">
                    {getLocalized(siteContent.hero.subheadline, lang)}
                  </p>

                  <div className="ftl-hero__actions">
                    {enabledBlockIds.has('quoter') && (
                      <button
                        type="button"
                        className="ftl-button ftl-button--primary"
                        onClick={() => scrollToSection('cotizador')}
                      >
                        <span>{getLocalized(siteContent.hero.ctaLabel, lang)}</span>
                        <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      className="ftl-button ftl-button--secondary"
                      onClick={() => setTripsOpen(true)}
                    >
                      {t.nav.myTrips}
                    </button>
                  </div>

                  {activeRoutes.length > 0 && enabledBlockIds.has('quoter') && (
                    <div className="ftl-hero__quick-routes">
                      <span className="ftl-hero__quick-label">{t.hero.quickRoutesLabel}</span>
                      <div className="ftl-hero__quick-list">
                        {activeRoutes.slice(0, 3).map((rt) => (
                          <button
                            key={rt.id}
                            type="button"
                            className="ftl-filter-btn"
                            onClick={() => handleApplyPresetRoute(rt)}
                          >
                            {getLocalized(rt.title, lang)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <ul className="ftl-hero__metrics">
                    <li>{t.hero.verifiedMetric1}</li>
                    <li>{t.hero.verifiedMetric2}</li>
                    <li>{t.hero.verifiedMetric3}</li>
                  </ul>
                </div>

                <div className="ftl-hero__media">
                  <SmartImage
                    src={heroSrc}
                    alt={getLocalized(siteContent.hero.headline, lang)}
                    className="ftl-hero__image"
                    fallbackLabel="San Carlos de Bariloche · Nahuel Huapi"
                  />
                </div>
              </div>
            </div>
          </section>
        );

      case 'quoter':
        return (
          <BarilocheQuoterMap
            key="quoter"
            blockConfig={block}
            selectedCategory={selectedCategory}
            onCategoryChange={(cat) => {
              setSelectedCategory(cat);
              setActiveFixedFareArs(undefined);
            }}
            origin={origin}
            destination={destination}
            waypoints={waypoints}
            isLoop={isLoop}
            activeCircuit={activeCircuit}
            circuitStopMinutes={circuitStopMinutes}
            onOriginChange={setOrigin}
            onDestinationChange={setDestination}
            onWaypointsChange={setWaypoints}
            onClearCircuit={handleClearCircuit}
            activeFixedFareArs={activeFixedFareArs}
            onClearFixedFare={() => setActiveFixedFareArs(undefined)}
            onStartCheckout={(draft) => setCheckoutDraft(draft)}
            quickRoutes={activeRoutes}
            onApplyPresetRoute={handleApplyPresetRoute}
          />
        );

      case 'services': {
        const eyebrow =
          (block.eyebrow && getLocalized(block.eyebrow, lang)) || t.servicesSection.eyebrow;
        const title =
          (block.title && getLocalized(block.title, lang)) || t.servicesSection.title;
        const lead =
          (block.lead && getLocalized(block.lead, lang)) || t.servicesSection.lead;
        return (
          <section key="services" id="servicios" className="ftl-section ftl-section--tinted">
            <div className="ftl-container">
              <header className="ftl-section__header">
                {eyebrow && <span className="ftl-section__eyebrow">{eyebrow}</span>}
                <h2 className="ftl-section__title">{title}</h2>
                {lead && <p className="ftl-section__lead">{lead}</p>}
              </header>

              {dbLoading && activeServices.length === 0 ? (
                <p className="ftl-empty-state">{t.common.loading}</p>
              ) : activeServices.length === 0 ? (
                <p className="ftl-empty-state">
                  Todavía no hay servicios activos en la base de datos.
                </p>
              ) : (
                <div className="ftl-services-bento">
                  {activeServices.map((srv, idx) => {
                    const img = resolveMediaUrl(srv.imageMediaId, srv.imageUrl);
                    const indexLabel = String(idx + 1).padStart(2, '0');
                    return (
                      <article
                        key={srv.id}
                        className={`ftl-service-card${
                          idx === 0 ? ' ftl-service-card--featured' : ''
                        }`}
                      >
                        <div className="ftl-service-card__media">
                          <SmartImage
                            src={img}
                            alt={getLocalized(srv.name, lang)}
                            className="ftl-service-card__img"
                          />
                        </div>
                        <div className="ftl-service-card__body">
                          <div className="ftl-service-card__head">
                            <span className="ftl-editorial-index">{indexLabel}.</span>
                            <span className="ftl-meta-line">
                              <span>
                                <Users size={13} aria-hidden="true" /> {srv.maxPassengers}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                <Briefcase size={13} aria-hidden="true" /> {srv.maxLuggage}
                              </span>
                            </span>
                          </div>
                          <h3 className="ftl-service-card__title">
                            {getLocalized(srv.name, lang)}
                          </h3>
                          <p className="ftl-service-card__desc">
                            {getLocalized(srv.description, lang)}
                          </p>
                          <div className="ftl-service-card__footer">
                            <div className="ftl-service-card__fare">
                              <span className="ftl-service-card__fare-label">
                                {t.servicesSection.baseFrom}
                              </span>
                              <strong className="ftl-mono">{formatArs(srv.baseFareArs)}</strong>
                            </div>
                            {enabledBlockIds.has('quoter') && (
                              <button
                                type="button"
                                className="ftl-link-btn"
                                onClick={() => handleQuoteServiceCategory(srv.category)}
                              >
                                <span>{t.servicesSection.quoteThis}</span>
                                <ArrowRight size={15} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'routes': {
        const eyebrow =
          (block.eyebrow && getLocalized(block.eyebrow, lang)) || t.routesSection.eyebrow;
        const title =
          (block.title && getLocalized(block.title, lang)) || t.routesSection.title;
        const lead =
          (block.lead && getLocalized(block.lead, lang)) || t.routesSection.lead;
        return (
          <section key="routes" id="rutas" className="ftl-section">
            <div className="ftl-container">
              <header className="ftl-section__header">
                {eyebrow && <span className="ftl-section__eyebrow">{eyebrow}</span>}
                <h2 className="ftl-section__title">{title}</h2>
                {lead && <p className="ftl-section__lead">{lead}</p>}
              </header>

              {dbLoading && activeRoutes.length === 0 ? (
                <p className="ftl-empty-state">{t.common.loading}</p>
              ) : activeRoutes.length === 0 ? (
                <p className="ftl-empty-state">
                  Todavía no hay rutas destacadas activas en la base de datos.
                </p>
              ) : (
                <div className="ftl-routes-grid">
                  {activeRoutes.map((rt) => {
                    const img = resolveMediaUrl(rt.imageMediaId, rt.imageUrl);
                    return (
                      <article key={rt.id} className="ftl-route-card">
                        <div className="ftl-route-card__media">
                          <SmartImage
                            src={img}
                            alt={getLocalized(rt.title, lang)}
                            className="ftl-route-card__img"
                          />
                        </div>
                        <div className="ftl-route-card__body">
                          <p className="ftl-meta-line">
                            <span>
                              <Clock size={13} aria-hidden="true" /> ~{rt.estimatedMin} min
                            </span>
                            {rt.estimatedKm && rt.estimatedKm > 0 ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="ftl-mono">~{rt.estimatedKm} km</span>
                              </>
                            ) : null}
                            {rt.waypoints && rt.waypoints.length > 0 ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {rt.waypoints.length + (rt.isLoop ? 1 : 2)} paradas
                                </span>
                              </>
                            ) : null}
                            <span aria-hidden="true">·</span>
                            <span className={rt.fixedFareArs > 0 ? 'ftl-meta-accent' : ''}>
                              {rt.fixedFareArs > 0
                                ? `${t.routesSection.fixedFare} ${formatArs(rt.fixedFareArs)}`
                                : t.routesSection.dynamicFare}
                            </span>
                          </p>
                          <h3 className="ftl-route-card__title">{getLocalized(rt.title, lang)}</h3>
                          <p className="ftl-route-card__desc">
                            {getLocalized(rt.description, lang)}
                          </p>
                          {enabledBlockIds.has('quoter') && (
                            <button
                              type="button"
                              className="ftl-button ftl-button--secondary ftl-button--sm"
                              onClick={() => handleApplyPresetRoute(rt)}
                            >
                              <span>{t.routesSection.loadInQuoter}</span>
                              <ArrowRight size={14} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'features': {
        const blockId = block.id || block.key;
        return (
          <FeaturesSection
            key={blockId}
            blockConfig={block}
            blockData={siteBlocksMap[blockId]}
            anchorId={blockId === 'features' ? 'ventajas' : blockId}
          />
        );
      }

      case 'faq': {
        const blockId = block.id || block.key;
        return (
          <FaqSection
            key={blockId}
            blockConfig={block}
            blockData={siteBlocksMap[blockId]}
            anchorId={blockId === 'faq' ? 'preguntas' : blockId}
          />
        );
      }

      case 'ctaBanner': {
        const blockId = block.id || block.key;
        return (
          <CtaBannerSection
            key={blockId}
            blockConfig={block}
            blockData={siteBlocksMap[blockId]}
            anchorId={blockId === 'ctaBanner' ? 'destacado' : blockId}
            onJumpToSection={scrollToSection}
          />
        );
      }

      case 'customBlock': {
        const blockId = block.id || block.key;
        return (
          <CustomContentSection
            key={blockId}
            blockConfig={block}
            blockData={siteBlocksMap[blockId]}
            anchorId={blockId === 'customBlock' ? 'info-extra' : blockId}
          />
        );
      }

      case 'splitMedia': {
        const blockId = block.id || block.key;
        return (
          <SplitMediaSection
            key={blockId}
            blockConfig={block}
            blockData={siteBlocksMap[blockId]}
            anchorId={blockId}
            onJumpToSection={scrollToSection}
          />
        );
      }

      case 'editorial':
        return (
          <EditorialSections
            key="editorial"
            blockConfig={block}
            selectedSectionSlug={selectedEditorialSlug}
          />
        );

      case 'reviews':
        return <ReviewsSection key="reviews" blockConfig={block} />;

      default:
        return null;
    }
  };

  return (
    <div className="ftl-app">
      {quotaExceeded && (
        <div className="ftl-quota-banner" role="status">
          <div className="ftl-container ftl-quota-banner__inner">
            <div className="ftl-quota-banner__text">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>
                La cuota gratuita de demostración de Google Maps alcanzó su límite temporal. El
                cotizador continúa operativo con estimación vial local.{' '}
                <a
                  href={GMP_QUOTA_DOCS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ftl-quota-banner__link"
                >
                  Cómo configurar tu propia clave de Google Maps
                </a>
              </span>
            </div>
            <button
              type="button"
              className="ftl-icon-btn"
              onClick={dismissQuotaBanner}
              aria-label="Cerrar aviso"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Strictly 3-Zone Single-Row Top Bar (Dynamic Links from CMS Layout & Areas) */}
      <header className="ftl-header">
        <div className="ftl-container ftl-header__inner">
          <a
            href="/"
            className="ftl-header__brand"
            onClick={(e) => {
              e.preventDefault();
              setActiveEditorialPage(null);
              navigate('/');
            }}
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={siteContent.logoAlt || siteContent.siteName}
                className="ftl-header__logo"
              />
            ) : (
              <span className="ftl-header__wordmark">{siteContent.siteName}</span>
            )}
          </a>

          <nav className="ftl-header__nav" aria-label="Navegación principal">
            {dynamicNavItems.map((item) => (
              <button
                key={item.key}
                type="button"
                className="ftl-header__nav-link"
                onClick={item.onClick}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="ftl-header__cta-zone">
            {enabledBlockIds.has('quoter') ? (
              <button
                type="button"
                className="ftl-button ftl-button--primary ftl-button--sm ftl-header__cta"
                onClick={() => scrollToSection('cotizador')}
              >
                {t.nav.bookNow}
              </button>
            ) : (
              <button
                type="button"
                className="ftl-button ftl-button--primary ftl-button--sm ftl-header__cta"
                onClick={() => setTripsOpen(true)}
              >
                {t.nav.myTrips}
              </button>
            )}
            <button
              type="button"
              className="ftl-icon-btn ftl-header__menu-toggle"
              aria-label="Abrir menú"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="ftl-mobile-nav">
            <div className="ftl-container ftl-mobile-nav__list">
              {dynamicNavItems.map((item) => (
                <button key={item.key} type="button" onClick={item.onClick}>
                  {item.label}
                </button>
              ))}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/admin');
                  }}
                >
                  {t.nav.admin}
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="ftl-main">
        {isAreaRoute && activeEditorialPage ? (
          <EditorialSections />
        ) : (
          <>{orderedLayout.map((block) => renderBlock(block))}</>
        )}
      </main>

      {/* Quiet Patagonian Footer (Dynamic links from active blocks + CMS areas) */}
      <footer className="ftl-footer">
        <div className="ftl-container">
          <div className="ftl-footer__grid">
            <div className="ftl-footer__col">
              <strong className="ftl-footer__brand">{siteContent.siteName}</strong>
              <p className="ftl-footer__desc">
                {getLocalized(siteContent.seo.metaDescription, lang)}
              </p>
              <div className="ftl-lang-switch" role="group" aria-label="Idioma">
                <Globe size={14} aria-hidden="true" />
                {(['es', 'pt', 'en'] as LangCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    className={`ftl-lang-switch__btn${
                      lang === code ? ' ftl-lang-switch__btn--active' : ''
                    }`}
                    onClick={() => setLang(code)}
                  >
                    {code.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="ftl-footer__col">
              <h4 className="ftl-footer__heading">San Carlos de Bariloche</h4>
              <ul className="ftl-footer__list">
                <li>
                  <MapPin size={14} aria-hidden="true" />
                  <span>{siteContent.contact.address}</span>
                </li>
                <li>
                  <Phone size={14} aria-hidden="true" />
                  <span>{siteContent.contact.phone}</span>
                </li>
                <li>
                  <Mail size={14} aria-hidden="true" />
                  <span>{siteContent.contact.email}</span>
                </li>
                <li>
                  <Clock size={14} aria-hidden="true" />
                  <span>{getLocalized(siteContent.contact.hours, lang)}</span>
                </li>
              </ul>
            </div>

            <div className="ftl-footer__col">
              <h4 className="ftl-footer__heading">Navegación</h4>
              <ul className="ftl-footer__links">
                {enabledBlockIds.has('quoter') && (
                  <li>
                    <button type="button" onClick={() => scrollToSection('cotizador')}>
                      {t.nav.quoter}
                    </button>
                  </li>
                )}
                {enabledBlockIds.has('services') && (
                  <li>
                    <button type="button" onClick={() => scrollToSection('servicios')}>
                      {t.nav.services}
                    </button>
                  </li>
                )}
                {enabledBlockIds.has('routes') && (
                  <li>
                    <button type="button" onClick={() => scrollToSection('rutas')}>
                      {t.routesSection.eyebrow}
                    </button>
                  </li>
                )}
                {enabledBlockIds.has('editorial') &&
                  navCmsSections.map((sec) => (
                    <li key={sec.id}>
                      <button type="button" onClick={() => jumpToEditorialSection(sec.slug)}>
                        {getLocalized(sec.title, lang)}
                      </button>
                    </li>
                  ))}
                {enabledBlockIds.has('faq') && (
                  <li>
                    <button type="button" onClick={() => scrollToSection(firstFaqAnchor)}>
                      FAQ
                    </button>
                  </li>
                )}
                {enabledBlockIds.has('reviews') && (
                  <li>
                    <button type="button" onClick={() => scrollToSection('opiniones')}>
                      {t.nav.reviews}
                    </button>
                  </li>
                )}
                <li>
                  <button type="button" onClick={() => setTripsOpen(true)}>
                    {t.nav.myTrips}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="ftl-footer__bottom">
            <span>
              © {new Date().getFullYear()} {siteContent.siteName} · Fedetelleva.com.ar
            </span>
            <button
              type="button"
              className="ftl-footer__admin-link"
              onClick={() => navigate('/admin')}
            >
              <Shield size={13} aria-hidden="true" />
              <span>{t.admin.title} (/admin)</span>
            </button>
          </div>
        </div>
      </footer>

      <CheckoutModal
        draft={checkoutDraft}
        onClose={() => setCheckoutDraft(null)}
        onOpenMyTrips={() => setTripsOpen(true)}
      />

      <MyTripsDrawer
        open={tripsOpen}
        onClose={() => setTripsOpen(false)}
        onRepeatRoute={handleRepeatTrip}
      />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
