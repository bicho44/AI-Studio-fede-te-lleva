import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import {
  CIRCUITO_CHICO_STOPS,
  DEFAULT_CMS_PAGES,
  DEFAULT_CMS_SECTIONS,
  DEFAULT_EXTRA_BLOCKS,
  DEFAULT_NIGHT_TARIFF,
  DEFAULT_ROUTES,
  DEFAULT_SEED_REVIEWS,
  DEFAULT_SERVICES,
  DEFAULT_SITE_CONTENT,
  DEFAULT_TRIP_EXTRAS,
  createDefaultSiteBlock,
  upgradeLegacyImageUrl,
} from '../data/defaults';
import { detectBrowserLanguage, DICTIONARIES, type UiDictionary } from '../data/i18n';
import { applyDynamicSeoAndFavicon, applyDynamicTheme } from '../utils/themeAndSeo';
import type {
  Booking,
  CmsPage,
  CmsSection,
  FeaturedRoute,
  LangCode,
  MediaAsset,
  Review,
  ServiceTier,
  SiteBlockDocument,
  SiteContent,
  UserProfile,
} from '../types';

interface AppContextValue {
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  t: UiDictionary;
  currentPath: string;
  navigate: (path: string) => void;
  user: User | null;
  userProfile: UserProfile | null;
  authReady: boolean;
  dbLoading: boolean;
  isAdmin: boolean;
  loginWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  siteContent: SiteContent;
  mediaList: MediaAsset[];
  mediaMap: Record<string, MediaAsset>;
  resolveMediaUrl: (mediaId: string | undefined, fallbackUrl: string | undefined) => string;
  sections: CmsSection[];
  pages: CmsPage[];
  services: ServiceTier[];
  routes: FeaturedRoute[];
  siteBlocks: SiteBlockDocument[];
  siteBlocksMap: Record<string, SiteBlockDocument>;
  approvedReviews: Review[];
  myReviews: Review[];
  allReviews: Review[];
  myBookings: Booking[];
  allBookings: Booking[];
  allUsers: UserProfile[];
  quotaExceeded: boolean;
  dismissQuotaBanner: () => void;
  activeEditorialPage: CmsPage | null;
  setActiveEditorialPage: (page: CmsPage | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<LangCode>(() => detectBrowserLanguage());
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [siteLoaded, setSiteLoaded] = useState(false);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [autoSeeding, setAutoSeeding] = useState(false);
  const autoSeedAttemptedRef = useRef(false);

  // Strict Firestore-only state: no hardcoded fallback lists rendered as fake DB data
  const [mediaList, setMediaList] = useState<MediaAsset[]>([]);
  const [sections, setSections] = useState<CmsSection[]>([]);
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [services, setServices] = useState<ServiceTier[]>([]);
  const [routes, setRoutes] = useState<FeaturedRoute[]>([]);
  const [siteBlocks, setSiteBlocks] = useState<SiteBlockDocument[]>([]);
  const [approvedReviews, setApprovedReviews] = useState<Review[]>([]);
  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [activeEditorialPage, setActiveEditorialPage] = useState<CmsPage | null>(null);

  const isPrimaryOwner = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL
  );
  const isAdmin = Boolean(
    isPrimaryOwner || (user && user.emailVerified && userProfile?.role === 'admin' && !userProfile?.blocked)
  );

  const setLang = useCallback((next: LangCode) => {
    setLangState(next);
    try {
      window.localStorage.setItem('ftl_lang', next);
    } catch {
      // ignore
    }
  }, []);

  const navigate = useCallback((path: string) => {
    const clean = path.startsWith('/') ? path : `/${path}`;
    if (window.location.pathname !== clean) {
      window.history.pushState({}, '', clean);
    }
    setCurrentPath(clean);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => setCurrentPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Case A Demo Key: listen for global Google Maps quota-exceeded events
  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Auth listener & user profile sync
  useEffect(() => {
    let profileUnsub: (() => void) | null = null;
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (profileUnsub) {
        profileUnsub();
        profileUnsub = null;
      }
      setUser(firebaseUser);
      if (!firebaseUser) {
        setUserProfile(null);
        setMyBookings([]);
        setMyReviews([]);
        setAllBookings([]);
        setAllReviews([]);
        setAllUsers([]);
        setAuthReady(true);
        return;
      }

      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const isOwnerEmail =
            firebaseUser.emailVerified &&
            firebaseUser.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL;
          await setDoc(userRef, {
            uid: firebaseUser.uid,
            displayName: (firebaseUser.displayName || 'Pasajero').slice(0, 120),
            email: (firebaseUser.email || 'user@fedetelleva.com.ar').slice(0, 160),
            phone: '',
            role: isOwnerEmail ? 'admin' : 'customer',
            blocked: false,
            preferredLanguage: detectBrowserLanguage(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.error('Error syncing user profile:', err);
      }

      profileUnsub = onSnapshot(
        userRef,
        (docSnap) => {
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          }
          setAuthReady(true);
        },
        (error) => {
          setAuthReady(true);
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      );
    });

    return () => {
      unsub();
      if (profileUnsub) profileUnsub();
    };
  }, []);

  // Automatic silent one-time Firestore initialization when the database is brand new (zero manual step)
  useEffect(() => {
    if (!authReady || !isAdmin || !user || autoSeedAttemptedRef.current) return;
    autoSeedAttemptedRef.current = true;

    const runAutoSeedIfNeeded = async () => {
      try {
        const [siteSnap, srvSnap, rtSnap, secSnap, pgSnap, revSnap, blkSnap] = await Promise.all([
          getDoc(doc(db, 'siteContent', 'main')),
          getDocs(query(collection(db, 'services'), limit(1))),
          getDocs(query(collection(db, 'routes'), limit(1))),
          getDocs(query(collection(db, 'cmsSections'), limit(1))),
          getDocs(query(collection(db, 'cmsPages'), limit(1))),
          getDocs(query(collection(db, 'reviews'), limit(1))),
          getDocs(query(collection(db, 'siteBlocks'), limit(1))),
        ]);

        const allCatalogEmpty = srvSnap.empty && rtSnap.empty && secSnap.empty && pgSnap.empty;
        if (siteSnap.exists() && !allCatalogEmpty && !blkSnap.empty) {
          return;
        }

        setAutoSeeding(true);

        const writeDocChecked = async (path: string, ref: ReturnType<typeof doc>, data: Record<string, unknown>) => {
          try {
            await setDoc(ref, data);
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, path);
          }
        };

        // Write each document in its own request so every write stays far below Firestore's
        // 1,000-expression-per-request rules evaluation cap.
        const stage1Writes: Promise<void>[] = [];

        if (!siteSnap.exists()) {
          stage1Writes.push(
            writeDocChecked('siteContent/main', doc(db, 'siteContent', 'main'), {
              ...DEFAULT_SITE_CONTENT,
              updatedAt: serverTimestamp(),
            })
          );
        }

        if (srvSnap.empty) {
          for (const srv of DEFAULT_SERVICES) {
            const { id, ...rest } = srv;
            stage1Writes.push(
              writeDocChecked(`services/${id}`, doc(db, 'services', id), {
                ...rest,
                updatedAt: serverTimestamp(),
              })
            );
          }
        }

        if (rtSnap.empty) {
          for (const rt of DEFAULT_ROUTES) {
            const { id, ...rest } = rt;
            stage1Writes.push(
              writeDocChecked(`routes/${id}`, doc(db, 'routes', id), {
                ...rest,
                updatedAt: serverTimestamp(),
              })
            );
          }
        }

        if (secSnap.empty) {
          for (const sec of DEFAULT_CMS_SECTIONS) {
            const { id, ...rest } = sec;
            stage1Writes.push(
              writeDocChecked(`cmsSections/${id}`, doc(db, 'cmsSections', id), {
                ...rest,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              })
            );
          }
        }

        if (revSnap.empty) {
          DEFAULT_SEED_REVIEWS.forEach((rev, idx) => {
            const revId = `rev_initial_${idx + 1}`;
            stage1Writes.push(
              writeDocChecked(`reviews/${revId}`, doc(db, 'reviews', revId), {
                ...rev,
                userId: user.uid,
                status: 'approved',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              })
            );
          });
        }

        if (stage1Writes.length > 0) {
          await Promise.all(stage1Writes);
        }

        if (blkSnap.empty) {
          const { id: _id, ...faqPayload } = createDefaultSiteBlock('faq', 'faq', true);
          await writeDocChecked('siteBlocks/faq', doc(db, 'siteBlocks', 'faq'), {
            ...faqPayload,
            updatedAt: serverTimestamp(),
          });
        }

        // Stage 2: CMS pages depend on parent cmsSections existing first
        if (pgSnap.empty) {
          await Promise.all(
            DEFAULT_CMS_PAGES.map((pg) => {
              const { id, ...rest } = pg;
              return writeDocChecked(`cmsPages/${id}`, doc(db, 'cmsPages', id), {
                ...rest,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            })
          );
        }
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('{"error":')) {
          throw error;
        }
        handleFirestoreError(error, OperationType.WRITE, 'auto-seed');
      } finally {
        setAutoSeeding(false);
      }
    };

    void runAutoSeedIfNeeded();
  }, [authReady, isAdmin, user]);

  // Public subscription: siteContent/main (always from Firestore)
  useEffect(() => {
    const ref = doc(db, 'siteContent', 'main');
    return onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as SiteContent;
          setSiteContent({
            ...data,
            nightTariff: data.nightTariff ?? DEFAULT_NIGHT_TARIFF,
            tripExtras: data.tripExtras ?? DEFAULT_TRIP_EXTRAS,
            extraBlocks: data.extraBlocks ?? DEFAULT_EXTRA_BLOCKS,
            hero: {
              ...data.hero,
              imageUrl: upgradeLegacyImageUrl(data.hero?.imageUrl),
            },
            seo: {
              ...data.seo,
              ogImageUrl: upgradeLegacyImageUrl(data.seo?.ogImageUrl),
            },
          });
        }
        setSiteLoaded(true);
      },
      (error) => {
        setSiteLoaded(true);
        handleFirestoreError(error, OperationType.GET, 'siteContent/main');
      }
    );
  }, []);

  // Public subscription: media library
  useEffect(() => {
    return onSnapshot(
      collection(db, 'media'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Omit<MediaAsset, 'id'>), id: d.id }))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() ?? 0;
            const tb = b.createdAt?.toMillis?.() ?? 0;
            return tb - ta;
          });
        setMediaList(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'media');
      }
    );
  }, []);

  // Subscriptions for services, routes, cmsSections, cmsPages, reviews — 100% live from Firestore
  useEffect(() => {
    if (!authReady) return;

    let servicesReady = false;
    let routesReady = false;
    const markCatalogLoaded = () => {
      if (servicesReady && routesReady) setCatalogLoaded(true);
    };

    const srvQuery = isAdmin
      ? collection(db, 'services')
      : query(collection(db, 'services'), where('active', '==', true));
    const unsubServices = onSnapshot(
      srvQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const raw = d.data() as Omit<ServiceTier, 'id'>;
            return { ...raw, id: d.id, imageUrl: upgradeLegacyImageUrl(raw.imageUrl) };
          })
          .sort((a, b) => a.sortOrder - b.sortOrder);
        setServices(list);
        servicesReady = true;
        markCatalogLoaded();
      },
      (error) => {
        servicesReady = true;
        markCatalogLoaded();
        handleFirestoreError(error, OperationType.LIST, 'services');
      }
    );

    const rtQuery = isAdmin
      ? collection(db, 'routes')
      : query(collection(db, 'routes'), where('active', '==', true));
    const unsubRoutes = onSnapshot(
      rtQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const raw = d.data() as Omit<FeaturedRoute, 'id'>;
            const upgradedImage = upgradeLegacyImageUrl(raw.imageUrl);
            // Upgrade legacy 2-point Circuito Chico doc in-memory until admin customizes & saves it
            if (
              d.id === 'rt-circuito-chico' &&
              (!raw.waypoints || raw.waypoints.length === 0) &&
              raw.isLoop === undefined
            ) {
              return {
                ...raw,
                id: d.id,
                imageUrl: upgradedImage,
                originName: CIRCUITO_CHICO_STOPS[0].address,
                originLat: CIRCUITO_CHICO_STOPS[0].lat,
                originLng: CIRCUITO_CHICO_STOPS[0].lng,
                destinationName: CIRCUITO_CHICO_STOPS[0].address,
                destinationLat: CIRCUITO_CHICO_STOPS[0].lat,
                destinationLng: CIRCUITO_CHICO_STOPS[0].lng,
                waypoints: CIRCUITO_CHICO_STOPS.slice(1),
                isLoop: true,
                stopMinutes: 60,
                estimatedKm: 42,
                estimatedMin: 150,
                fixedFareArs: 0,
              };
            }
            return { ...raw, id: d.id, imageUrl: upgradedImage };
          })
          .sort((a, b) => a.sortOrder - b.sortOrder);
        setRoutes(list);
        routesReady = true;
        markCatalogLoaded();
      },
      (error) => {
        routesReady = true;
        markCatalogLoaded();
        handleFirestoreError(error, OperationType.LIST, 'routes');
      }
    );

    const secQuery = isAdmin
      ? collection(db, 'cmsSections')
      : query(collection(db, 'cmsSections'), where('status', '==', 'published'));
    const unsubSections = onSnapshot(
      secQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Omit<CmsSection, 'id'>), id: d.id }))
          .sort((a, b) => a.sortOrder - b.sortOrder);
        setSections(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'cmsSections')
    );

    const pageQuery = isAdmin
      ? collection(db, 'cmsPages')
      : query(collection(db, 'cmsPages'), where('status', '==', 'published'));
    const unsubPages = onSnapshot(
      pageQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const raw = d.data() as Omit<CmsPage, 'id'>;
            return { ...raw, id: d.id, imageUrl: upgradeLegacyImageUrl(raw.imageUrl) };
          })
          .sort((a, b) => a.sortOrder - b.sortOrder);
        setPages(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'cmsPages')
    );

    // Approved reviews (public, 100% from Firestore)
    const approvedRevQuery = query(collection(db, 'reviews'), where('status', '==', 'approved'));
    const unsubApprovedReviews = onSnapshot(
      approvedRevQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Omit<Review, 'id'>), id: d.id }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setApprovedReviews(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'reviews')
    );

    const blkQuery = isAdmin
      ? collection(db, 'siteBlocks')
      : query(collection(db, 'siteBlocks'), where('enabled', '==', true));
    const unsubSiteBlocks = onSnapshot(
      blkQuery,
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data() as Omit<SiteBlockDocument, 'id'>;
          return {
            ...raw,
            id: d.id,
            splitMedia: raw.splitMedia
              ? {
                  ...raw.splitMedia,
                  imageUrl: upgradeLegacyImageUrl(raw.splitMedia.imageUrl),
                }
              : createDefaultSiteBlock(d.id, raw.blockType, raw.enabled).splitMedia,
          };
        });
        setSiteBlocks(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'siteBlocks')
    );

    return () => {
      unsubServices();
      unsubRoutes();
      unsubSections();
      unsubPages();
      unsubApprovedReviews();
      unsubSiteBlocks();
    };
  }, [authReady, isAdmin]);

  // User-scoped bookings & reviews
  useEffect(() => {
    if (!authReady || !user) return;

    const myBookingsQ = query(collection(db, 'bookings'), where('userId', '==', user.uid));
    const unsubBookings = onSnapshot(
      myBookingsQ,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Omit<Booking, 'id'>), id: d.id }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setMyBookings(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'bookings')
    );

    const myReviewsQ = query(collection(db, 'reviews'), where('userId', '==', user.uid));
    const unsubMyReviews = onSnapshot(
      myReviewsQ,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Omit<Review, 'id'>), id: d.id }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setMyReviews(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'reviews')
    );

    return () => {
      unsubBookings();
      unsubMyReviews();
    };
  }, [authReady, user]);

  // Admin-only global subscriptions
  useEffect(() => {
    if (!authReady || !isAdmin) return;

    const unsubAllBookings = onSnapshot(
      collection(db, 'bookings'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Omit<Booking, 'id'>), id: d.id }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setAllBookings(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'bookings')
    );

    const unsubAllReviews = onSnapshot(
      collection(db, 'reviews'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Omit<Review, 'id'>), id: d.id }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setAllReviews(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'reviews')
    );

    const unsubAllUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as UserProfile)
          .sort((a, b) => a.email.localeCompare(b.email));
        setAllUsers(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'users')
    );

    return () => {
      unsubAllBookings();
      unsubAllReviews();
      unsubAllUsers();
    };
  }, [authReady, isAdmin]);

  const mediaMap = useMemo<Record<string, MediaAsset>>(() => {
    const map: Record<string, MediaAsset> = {};
    for (const item of mediaList) {
      map[item.id] = item;
    }
    return map;
  }, [mediaList]);

  const siteBlocksMap = useMemo<Record<string, SiteBlockDocument>>(() => {
    const map: Record<string, SiteBlockDocument> = {};
    for (const blk of siteBlocks) {
      map[blk.id] = blk;
    }
    return map;
  }, [siteBlocks]);

  const resolveMediaUrl = useCallback(
    (mediaId: string | undefined, fallbackUrl: string | undefined): string => {
      if (mediaId && mediaMap[mediaId]?.dataUrl) {
        return mediaMap[mediaId].dataUrl;
      }
      return upgradeLegacyImageUrl(fallbackUrl);
    },
    [mediaMap]
  );

  // Live theme injection (:root CSS variables)
  useEffect(() => {
    applyDynamicTheme(siteContent.theme);
  }, [siteContent.theme]);

  // Live SEO & Favicon update
  useEffect(() => {
    applyDynamicSeoAndFavicon(siteContent, lang, resolveMediaUrl, activeEditorialPage);
  }, [siteContent, lang, resolveMediaUrl, activeEditorialPage]);

  const loginWithGoogle = useCallback(async () => {
    try {
      return await signInWithGoogle();
    } catch (error) {
      console.error('Google sign-in error:', error);
      return null;
    }
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
  }, []);

  const dbLoading = !authReady || !siteLoaded || !catalogLoaded || autoSeeding;

  const value: AppContextValue = {
    lang,
    setLang,
    t: DICTIONARIES[lang],
    currentPath,
    navigate,
    user,
    userProfile,
    authReady,
    dbLoading,
    isAdmin,
    loginWithGoogle,
    logout,
    siteContent,
    mediaList,
    mediaMap,
    resolveMediaUrl,
    sections,
    pages,
    services,
    routes,
    siteBlocks,
    siteBlocksMap,
    approvedReviews,
    myReviews,
    allReviews,
    myBookings,
    allBookings,
    allUsers,
    quotaExceeded,
    dismissQuotaBanner: () => setQuotaExceeded(false),
    activeEditorialPage,
    setActiveEditorialPage,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
