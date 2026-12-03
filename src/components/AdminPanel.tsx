import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck,
  Car,
  ChevronRight,
  ExternalLink,
  FileText,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  Lock,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Palette,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_HOME_LAYOUT } from '../data/defaults';
import { formatBytes } from '../utils/themeAndSeo';
import { AdminBrandTab } from './admin/AdminBrandTab';
import { AdminLayoutTab } from './admin/AdminLayoutTab';
import { AdminMediaTab } from './admin/AdminMediaTab';
import { AdminPagesView, AdminSectionsView } from './admin/AdminCmsTab';
import {
  AdminBookingsTab,
  AdminReviewsTab,
  AdminRoutesTab,
  AdminServicesTab,
  AdminUsersTab,
} from './admin/AdminOperationsTabs';

type AdminRouteKey =
  | 'dashboard'
  | 'layout'
  | 'brand'
  | 'sections'
  | 'pages'
  | 'media'
  | 'services'
  | 'routes'
  | 'bookings'
  | 'reviews'
  | 'users';

interface NavItem {
  key: AdminRouteKey;
  path: string;
  label: string;
  group: string;
  icon: React.ReactNode;
  badge?: number;
}

function parseAdminRoute(pathname: string): AdminRouteKey {
  const clean = pathname.replace(/\/+$/, '');
  const parts = clean.split('/').filter(Boolean); // ['admin', sub?]
  const sub = parts[1] || '';
  const valid: AdminRouteKey[] = [
    'layout',
    'brand',
    'sections',
    'pages',
    'media',
    'services',
    'routes',
    'bookings',
    'reviews',
    'users',
  ];
  if (valid.includes(sub as AdminRouteKey)) {
    return sub as AdminRouteKey;
  }
  return 'dashboard';
}

export const AdminPanel: React.FC = () => {
  const {
    t,
    user,
    authReady,
    isAdmin,
    loginWithGoogle,
    logout,
    currentPath,
    navigate,
    siteContent,
    sections,
    pages,
    mediaList,
    services,
    routes,
    allBookings,
    allReviews,
    allUsers,
  } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeRoute = parseAdminRoute(currentPath);
  const pendingReviewsCount = useMemo(
    () => allReviews.filter((r) => r.status === 'pending').length,
    [allReviews]
  );
  const activeBookingsCount = useMemo(
    () => allBookings.filter((b) => b.status === 'confirmed' || b.status === 'in_progress').length,
    [allBookings]
  );
  const mediaTotalBytes = useMemo(
    () => mediaList.reduce((acc, m) => acc + (m.sizeBytes || 0), 0),
    [mediaList]
  );
  const enabledBlocksCount = useMemo(() => {
    const blocks =
      siteContent.layout && siteContent.layout.length > 0
        ? siteContent.layout
        : DEFAULT_HOME_LAYOUT;
    return blocks.filter((b) => b.enabled).length;
  }, [siteContent.layout]);

  const navItems: NavItem[] = useMemo(
    () => [
      {
        key: 'dashboard',
        path: '/admin',
        label: 'Escritorio',
        group: 'General',
        icon: <LayoutDashboard size={17} aria-hidden="true" />,
      },
      {
        key: 'layout',
        path: '/admin/layout',
        label: 'Estructura del sitio',
        group: 'Sitio y Diseño',
        icon: <LayoutTemplate size={17} aria-hidden="true" />,
      },
      {
        key: 'brand',
        path: '/admin/brand',
        label: 'Marca, Colores y SEO',
        group: 'Sitio y Diseño',
        icon: <Palette size={17} aria-hidden="true" />,
      },
      {
        key: 'sections',
        path: '/admin/sections',
        label: 'Áreas / Secciones',
        group: 'CMS Editorial',
        icon: <FolderTree size={17} aria-hidden="true" />,
      },
      {
        key: 'pages',
        path: '/admin/pages',
        label: 'Páginas',
        group: 'CMS Editorial',
        icon: <FileText size={17} aria-hidden="true" />,
      },
      {
        key: 'media',
        path: '/admin/media',
        label: 'Mediateca WebP',
        group: 'CMS Editorial',
        icon: <ImageIcon size={17} aria-hidden="true" />,
      },
      {
        key: 'services',
        path: '/admin/services',
        label: 'Servicios y Flota',
        group: 'Operación',
        icon: <Car size={17} aria-hidden="true" />,
      },
      {
        key: 'routes',
        path: '/admin/routes',
        label: 'Rutas y Excursiones',
        group: 'Operación',
        icon: <MapPin size={17} aria-hidden="true" />,
      },
      {
        key: 'bookings',
        path: '/admin/bookings',
        label: 'Reservas',
        group: 'Operación',
        icon: <CalendarCheck size={17} aria-hidden="true" />,
        badge: activeBookingsCount > 0 ? activeBookingsCount : undefined,
      },
      {
        key: 'reviews',
        path: '/admin/reviews',
        label: 'Comentarios',
        group: 'Operación',
        icon: <MessageSquare size={17} aria-hidden="true" />,
        badge: pendingReviewsCount > 0 ? pendingReviewsCount : undefined,
      },
      {
        key: 'users',
        path: '/admin/users',
        label: 'Usuarios y Roles',
        group: 'Sistema',
        icon: <Users size={17} aria-hidden="true" />,
      },
    ],
    [activeBookingsCount, pendingReviewsCount]
  );

  const groupedNav = useMemo(() => {
    const groups: { title: string; items: NavItem[] }[] = [];
    for (const item of navItems) {
      let existing = groups.find((g) => g.title === item.group);
      if (!existing) {
        existing = { title: item.group, items: [] };
        groups.push(existing);
      }
      existing.items.push(item);
    }
    return groups;
  }, [navItems]);

  const currentNav = navItems.find((i) => i.key === activeRoute) || navItems[0];

  const handleGo = (path: string) => {
    setSidebarOpen(false);
    navigate(path);
  };

  if (!authReady) {
    return (
      <div className="ftl-bo-gate">
        <div className="ftl-admin-gate__card">
          <p className="ftl-empty-state">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="ftl-bo-gate">
        <div className="ftl-admin-gate__card">
          <Lock size={30} className="ftl-admin-gate__icon" aria-hidden="true" />
          <h1 className="ftl-admin-gate__title">{t.admin.restrictedTitle}</h1>
          <p className="ftl-admin-gate__body">{t.admin.restrictedBody}</p>
          {user && !isAdmin && (
            <p className="ftl-meta-line">
              Sesión actual sin privilegios de administración: {user.email}
            </p>
          )}
          <div className="ftl-admin-gate__actions">
            <button
              type="button"
              className="ftl-button ftl-button--ghost"
              onClick={() => navigate('/')}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>{t.admin.backToSite}</span>
            </button>
            <button
              type="button"
              className="ftl-button ftl-button--primary"
              onClick={() => void loginWithGoogle()}
            >
              {t.nav.signIn} con Google
            </button>
          </div>
        </div>
      </div>
    );
  }

  const publishedPagesCount = pages.filter((p) => p.status === 'published').length;

  return (
    <div className="ftl-bo">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="ftl-bo__backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left CMS Sidebar */}
      <aside className={`ftl-bo__sidebar${sidebarOpen ? ' ftl-bo__sidebar--open' : ''}`}>
        <div className="ftl-bo__brand-bar">
          <button
            type="button"
            className="ftl-bo__brand-btn"
            onClick={() => handleGo('/admin')}
          >
            <span className="ftl-bo__brand-name">{siteContent.siteName}</span>
            <span className="ftl-bo__brand-tag">CMS Admin</span>
          </button>
          <button
            type="button"
            className="ftl-icon-btn ftl-bo__sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Cerrar menú lateral"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="ftl-bo__nav" aria-label="Navegación CMS">
          {groupedNav.map((group) => (
            <div key={group.title} className="ftl-bo__nav-group">
              <span className="ftl-bo__nav-heading">{group.title}</span>
              <ul className="ftl-bo__nav-list">
                {group.items.map((item) => {
                  const isActive = item.key === activeRoute;
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        className={`ftl-bo__nav-item${isActive ? ' ftl-bo__nav-item--active' : ''}`}
                        onClick={() => handleGo(item.path)}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <span className="ftl-bo__nav-icon">{item.icon}</span>
                        <span className="ftl-bo__nav-label">{item.label}</span>
                        {item.badge !== undefined && (
                          <span className="ftl-bo__nav-count ftl-mono">{item.badge}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="ftl-bo__sidebar-foot">
          <button
            type="button"
            className="ftl-bo__site-link"
            onClick={() => navigate('/')}
          >
            <ExternalLink size={15} aria-hidden="true" />
            <span>Ver sitio público</span>
          </button>
        </div>
      </aside>

      {/* Main Backoffice Workspace */}
      <div className="ftl-bo__workspace">
        <header className="ftl-bo__topbar">
          <div className="ftl-bo__topbar-left">
            <button
              type="button"
              className="ftl-icon-btn ftl-bo__menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menú lateral"
            >
              <Menu size={19} />
            </button>

            <nav className="ftl-bo__breadcrumbs" aria-label="Ruta actual">
              <button
                type="button"
                className="ftl-bo__crumb-btn"
                onClick={() => handleGo('/admin')}
              >
                Admin
              </button>
              {activeRoute !== 'dashboard' && (
                <>
                  <ChevronRight size={14} aria-hidden="true" />
                  <span className="ftl-bo__crumb-current">{currentNav.label}</span>
                </>
              )}
            </nav>
          </div>

          <div className="ftl-bo__topbar-right">
            <span className="ftl-bo__user-email ftl-mono">{user.email}</span>
            <button
              type="button"
              className="ftl-button ftl-button--ghost ftl-button--sm"
              onClick={() => navigate('/')}
            >
              <ExternalLink size={14} aria-hidden="true" />
              <span>Sitio</span>
            </button>
            <button
              type="button"
              className="ftl-button ftl-button--ghost ftl-button--sm"
              onClick={() => void logout()}
              title="Cerrar sesión"
            >
              <LogOut size={14} aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>
        </header>

        <main className="ftl-bo__main">
          {activeRoute === 'dashboard' && (
            <div className="ftl-bo-view">
              <div className="ftl-bo-view__header">
                <div>
                  <h1 className="ftl-bo-view__title">Escritorio del CMS</h1>
                  <p className="ftl-bo-view__subtitle">
                    Estado en tiempo real de {siteContent.siteName} conectado a Firestore.
                  </p>
                </div>
                <div className="ftl-bo-view__actions">
                  <button
                    type="button"
                    className="ftl-button ftl-button--secondary ftl-button--sm"
                    onClick={() => handleGo('/admin/layout')}
                  >
                    Configurar portada
                  </button>
                  <button
                    type="button"
                    className="ftl-button ftl-button--primary ftl-button--sm"
                    onClick={() => handleGo('/admin/pages')}
                  >
                    Gestionar páginas
                  </button>
                </div>
              </div>

              <div className="ftl-bo-kpi-grid">
                <button
                  type="button"
                  className="ftl-bo-kpi"
                  onClick={() => handleGo('/admin/pages')}
                >
                  <span className="ftl-bo-kpi__label">Páginas CMS</span>
                  <strong className="ftl-bo-kpi__value ftl-mono">
                    {publishedPagesCount} / {pages.length}
                  </strong>
                  <span className="ftl-bo-kpi__meta">
                    En {sections.length} área(s) editoriales
                  </span>
                </button>

                <button
                  type="button"
                  className="ftl-bo-kpi"
                  onClick={() => handleGo('/admin/layout')}
                >
                  <span className="ftl-bo-kpi__label">Bloques de portada</span>
                  <strong className="ftl-bo-kpi__value ftl-mono">
                    {enabledBlocksCount} / {DEFAULT_HOME_LAYOUT.length}
                  </strong>
                  <span className="ftl-bo-kpi__meta">Visibles en la página principal</span>
                </button>

                <button
                  type="button"
                  className="ftl-bo-kpi"
                  onClick={() => handleGo('/admin/bookings')}
                >
                  <span className="ftl-bo-kpi__label">Reservas activas</span>
                  <strong className="ftl-bo-kpi__value ftl-mono">{activeBookingsCount}</strong>
                  <span className="ftl-bo-kpi__meta">{allBookings.length} reservas totales</span>
                </button>

                <button
                  type="button"
                  className="ftl-bo-kpi"
                  onClick={() => handleGo('/admin/reviews')}
                >
                  <span className="ftl-bo-kpi__label">Opiniones pendientes</span>
                  <strong className="ftl-bo-kpi__value ftl-mono">{pendingReviewsCount}</strong>
                  <span className="ftl-bo-kpi__meta">{allReviews.length} comentarios totales</span>
                </button>

                <button
                  type="button"
                  className="ftl-bo-kpi"
                  onClick={() => handleGo('/admin/media')}
                >
                  <span className="ftl-bo-kpi__label">Mediateca WebP</span>
                  <strong className="ftl-bo-kpi__value ftl-mono">{mediaList.length}</strong>
                  <span className="ftl-bo-kpi__meta">{formatBytes(mediaTotalBytes)} en Firestore</span>
                </button>

                <button
                  type="button"
                  className="ftl-bo-kpi"
                  onClick={() => handleGo('/admin/services')}
                >
                  <span className="ftl-bo-kpi__label">Flota y Rutas</span>
                  <strong className="ftl-bo-kpi__value ftl-mono">
                    {services.length} · {routes.length}
                  </strong>
                  <span className="ftl-bo-kpi__meta">{allUsers.length} usuarios registrados</span>
                </button>
              </div>

              <div className="ftl-bo-surface ftl-bo-surface--padded">
                <h2 className="ftl-bo-aside-title">Accesos rápidos de edición</h2>
                <div className="ftl-bo-quick-grid">
                  <button
                    type="button"
                    className="ftl-bo-quick-card"
                    onClick={() => handleGo('/admin/pages')}
                  >
                    <FileText size={18} aria-hidden="true" />
                    <div>
                      <strong>Redactar o editar páginas</strong>
                      <span>Editor enriquecido con H2/H3/H4, negritas, listas e imágenes WebP.</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="ftl-bo-quick-card"
                    onClick={() => handleGo('/admin/layout')}
                  >
                    <LayoutTemplate size={18} aria-hidden="true" />
                    <div>
                      <strong>Estructura de la portada</strong>
                      <span>Mostrar, ocultar o reordenar bloques y títulos del inicio.</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="ftl-bo-quick-card"
                    onClick={() => handleGo('/admin/brand')}
                  >
                    <Palette size={18} aria-hidden="true" />
                    <div>
                      <strong>Marca, paleta de colores y SEO</strong>
                      <span>Cambiar colores primario/secundario/destaque, logo y favicon.</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="ftl-bo-quick-card"
                    onClick={() => handleGo('/admin/media')}
                  >
                    <ImageIcon size={18} aria-hidden="true" />
                    <div>
                      <strong>Mediateca WebP y cuota</strong>
                      <span>Subir, recortar, comprimir, reemplazar o borrar imágenes.</span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeRoute === 'layout' && <AdminLayoutTab />}
          {activeRoute === 'brand' && <AdminBrandTab />}
          {activeRoute === 'sections' && <AdminSectionsView />}
          {activeRoute === 'pages' && <AdminPagesView />}
          {activeRoute === 'media' && <AdminMediaTab />}
          {activeRoute === 'services' && <AdminServicesTab />}
          {activeRoute === 'routes' && <AdminRoutesTab />}
          {activeRoute === 'bookings' && <AdminBookingsTab />}
          {activeRoute === 'reviews' && <AdminReviewsTab />}
          {activeRoute === 'users' && <AdminUsersTab />}
        </main>
      </div>
    </div>
  );
};
