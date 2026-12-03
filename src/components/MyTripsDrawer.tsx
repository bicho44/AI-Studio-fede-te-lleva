import React, { useMemo, useState } from 'react';
import { RotateCcw, X, XCircle } from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { formatArs } from '../utils/themeAndSeo';
import type { Booking, BookingPoint, ServiceCategory } from '../types';

interface MyTripsDrawerProps {
  open: boolean;
  onClose: () => void;
  onRepeatRoute: (
    origin: BookingPoint,
    destination: BookingPoint,
    category: ServiceCategory,
    waypoints?: BookingPoint[],
    isLoop?: boolean
  ) => void;
}

export const MyTripsDrawer: React.FC<MyTripsDrawerProps> = ({
  open,
  onClose,
  onRepeatRoute,
}) => {
  const { t, user, loginWithGoogle, myBookings } = useApp();
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'cancelled'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return myBookings.filter((bk) => {
      if (filter === 'active') return bk.status === 'confirmed' || bk.status === 'in_progress';
      if (filter === 'completed') return bk.status === 'completed';
      if (filter === 'cancelled') return bk.status === 'cancelled';
      return true;
    });
  }, [myBookings, filter]);

  if (!open) return null;

  const statusText = (status: Booking['status']) => {
    if (status === 'confirmed') return t.trips.statusConfirmed;
    if (status === 'in_progress') return t.trips.statusInProgress;
    if (status === 'completed') return t.trips.statusCompleted;
    return t.trips.statusCancelled;
  };

  const handleCancel = async (booking: Booking) => {
    if (booking.status !== 'confirmed') return;
    setBusyId(booking.id);
    try {
      await updateDoc(doc(db, 'bookings', booking.id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="ftl-drawer-backdrop" role="dialog" aria-modal="true" aria-label={t.trips.title}>
      <aside className="ftl-drawer">
        <div className="ftl-drawer__header">
          <div>
            <h3 className="ftl-drawer__title">{t.trips.title}</h3>
            <p className="ftl-meta-line">{t.trips.subtitle}</p>
          </div>
          <button type="button" className="ftl-icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>

        {!user ? (
          <div className="ftl-drawer__empty">
            <p>{t.trips.signInPrompt}</p>
            <button
              type="button"
              className="ftl-button ftl-button--primary"
              onClick={() => void loginWithGoogle()}
            >
              {t.nav.signIn} con Google
            </button>
          </div>
        ) : (
          <>
            <div className="ftl-drawer__filters">
              <div className="ftl-segmented">
                {(
                  [
                    ['all', t.trips.filterAll],
                    ['active', t.trips.filterActive],
                    ['completed', t.trips.filterCompleted],
                    ['cancelled', t.trips.filterCancelled],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`ftl-segmented__btn${filter === key ? ' ftl-segmented__btn--active' : ''}`}
                    onClick={() => setFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ftl-drawer__list">
              {filtered.length === 0 ? (
                <p className="ftl-empty-state">{t.trips.emptyTrips}</p>
              ) : (
                filtered.map((bk) => (
                  <article key={bk.id} className="ftl-trip-card">
                    <div className="ftl-trip-card__top">
                      <span className="ftl-mono ftl-trip-card__code">{bk.bookingCode}</span>
                      <span className={`ftl-status ftl-status--${bk.status}`}>
                        {statusText(bk.status)}
                      </span>
                    </div>
                    <p className="ftl-trip-card__route">
                      {bk.routeTitle && <span className="ftl-meta-accent">{bk.routeTitle}</span>}
                      <strong>{bk.origin.address}</strong>
                      {bk.waypoints && bk.waypoints.length > 0 && (
                        <span className="ftl-meta-line">
                          +{bk.waypoints.length} paradas{bk.isLoop ? ' · Circuito circular' : ''}
                        </span>
                      )}
                      <span>→ {bk.destination.address}</span>
                    </p>
                    <p className="ftl-meta-line">
                      <span>{bk.vehicleName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="ftl-mono">{formatArs(bk.fareBreakdown.totalArs)}</span>
                      {bk.fareBreakdown.nightTariffApplied && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="ftl-meta-accent">
                            Nocturno +{bk.fareBreakdown.nightTariffPercent ?? 0}%
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>
                        {bk.payment.status === 'paid'
                          ? `${t.trips.paidLabel} (${bk.payment.brand})`
                          : t.trips.pendingCashLabel}
                      </span>
                    </p>
                    {bk.driverNote && (
                      <p className="ftl-trip-card__note">Nota operativa: {bk.driverNote}</p>
                    )}
                    <div className="ftl-trip-card__actions">
                      <button
                        type="button"
                        className="ftl-button ftl-button--ghost ftl-button--sm"
                        onClick={() => {
                          onRepeatRoute(
                            bk.origin,
                            bk.destination,
                            bk.serviceType,
                            bk.waypoints,
                            bk.isLoop
                          );
                          onClose();
                        }}
                      >
                        <RotateCcw size={14} aria-hidden="true" />
                        <span>{t.trips.repeatTrip}</span>
                      </button>
                      {bk.status === 'confirmed' && (
                        <button
                          type="button"
                          className="ftl-button ftl-button--danger-ghost ftl-button--sm"
                          disabled={busyId === bk.id}
                          onClick={() => void handleCancel(bk)}
                        >
                          <XCircle size={14} aria-hidden="true" />
                          <span>{t.trips.cancelTrip}</span>
                        </button>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
};
