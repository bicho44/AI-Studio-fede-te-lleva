import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Banknote,
  Smartphone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { getLocalized } from '../data/i18n';
import {
  detectCardBrand,
  formatArs,
  generateBookingCode,
  validateLuhn,
} from '../utils/themeAndSeo';
import { HelpTip } from './HelpTip';
import type { PaymentMethod, QuoteDraft } from '../types';

interface CheckoutModalProps {
  draft: QuoteDraft | null;
  onClose: () => void;
  onOpenMyTrips: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  draft,
  onClose,
  onOpenMyTrips,
}) => {
  const { lang, t, user, userProfile, loginWithGoogle } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [passengerName, setPassengerName] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [passengers, setPassengers] = useState(2);
  const [flightNumber, setFlightNumber] = useState('');
  const [notes, setNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardDni, setCardDni] = useState('');
  const [installments, setInstallments] = useState<1 | 3>(1);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedCode, setConfirmedCode] = useState('');
  const [confirmedTxRef, setConfirmedTxRef] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!draft) return;
    setStep(1);
    setErrorMsg(null);
    setCopied(false);
    setCardNumber('');
    setCardCvv('');
    setCardExpiry('');
    setCardDni('');
    setPassengerName(userProfile?.displayName || user?.displayName || '');
    setCardHolder(userProfile?.displayName || user?.displayName || '');
    setPassengerPhone(userProfile?.phone || '');
    setPassengers(Math.min(2, draft.service.maxPassengers));
    setFlightNumber('');
    setNotes('');
  }, [draft, user, userProfile]);

  if (!draft) return null;

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (passengerName.trim().length < 2) {
      setErrorMsg('Ingresá tu nombre y apellido completo.');
      return;
    }
    if (passengerPhone.replace(/\D/g, '').length < 6) {
      setErrorMsg('Ingresá un teléfono o WhatsApp válido para coordinar el viaje.');
      return;
    }
    if (passengers < 1 || passengers > draft.service.maxPassengers) {
      setErrorMsg(`Este vehículo admite hasta ${draft.service.maxPassengers} pasajeros.`);
      return;
    }
    setStep(2);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    let last4 = '';
    let brand = '';

    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (!validateLuhn(digits)) {
        setErrorMsg('El número de tarjeta no es válido. Verificá los dígitos ingresados.');
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        setErrorMsg('Ingresá la fecha de vencimiento con formato MM/AA.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setErrorMsg('Ingresá un código de seguridad (CVV) válido de 3 o 4 dígitos.');
        return;
      }
      if (cardHolder.trim().length < 3 || cardDni.trim().length < 5) {
        setErrorMsg('Completá el nombre del titular y documento.');
        return;
      }
      last4 = digits.slice(-4);
      brand = detectCardBrand(digits);
    } else if (paymentMethod === 'mercadopago') {
      brand = 'Mercado Pago';
    } else {
      brand = 'Efectivo ARS';
    }

    setSubmitting(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        currentUser = await loginWithGoogle();
      }
      if (!currentUser) {
        setErrorMsg('Necesitás iniciar sesión con Google para confirmar y guardar tu reserva.');
        setSubmitting(false);
        return;
      }

      if (userProfile?.blocked) {
        setErrorMsg('Tu cuenta se encuentra restringida por un administrador.');
        setSubmitting(false);
        return;
      }

      const bookingCode = generateBookingCode();
      const txRef =
        paymentMethod === 'card'
          ? `AUTH-${Math.random().toString(36).slice(2, 10).toUpperCase()}`
          : paymentMethod === 'mercadopago'
          ? `MP-${Date.now().toString().slice(-8)}`
          : `CASH-${bookingCode.slice(4)}`;

      const bookingId = `bk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

      const cleanWaypoints = (draft.waypoints || []).slice(0, 18).map((wp) => ({
        address: wp.address.slice(0, 240),
        lat: wp.lat,
        lng: wp.lng,
      }));

      // Never store sensitive full PAN or CVV in Firestore
      await setDoc(doc(db, 'bookings', bookingId), {
        userId: currentUser.uid,
        bookingCode,
        serviceType: draft.serviceType,
        serviceId: draft.service.id,
        vehicleName: getLocalized(draft.service.name, lang).slice(0, 100),
        origin: {
          address: draft.origin.address.slice(0, 240),
          lat: draft.origin.lat,
          lng: draft.origin.lng,
        },
        destination: {
          address: draft.destination.address.slice(0, 240),
          lat: draft.destination.lat,
          lng: draft.destination.lng,
        },
        ...(cleanWaypoints.length > 0 ? { waypoints: cleanWaypoints } : {}),
        ...(draft.isLoop ? { isLoop: true } : {}),
        ...(draft.routeTitle ? { routeTitle: draft.routeTitle.slice(0, 120) } : {}),
        distanceKm: draft.distanceKm,
        durationMin: draft.durationMin,
        scheduledFor: draft.scheduledFor.slice(0, 64),
        passengers,
        passengerName: passengerName.trim().slice(0, 120),
        passengerPhone: passengerPhone.trim().slice(0, 40),
        flightNumber: flightNumber.trim().slice(0, 32),
        extras: draft.extras.slice(0, 15),
        notes: notes.trim().slice(0, 400),
        fareBreakdown: {
          baseArs: draft.fareBreakdown.baseArs,
          distanceArs: draft.fareBreakdown.distanceArs,
          extrasArs: draft.fareBreakdown.extrasArs,
          nightSurchargeArs: draft.fareBreakdown.nightSurchargeArs ?? 0,
          nightTariffApplied: Boolean(draft.fareBreakdown.nightTariffApplied),
          nightTariffPercent: draft.fareBreakdown.nightTariffPercent ?? 0,
          totalArs: draft.fareBreakdown.totalArs,
        },
        payment: {
          method: paymentMethod,
          status: paymentMethod === 'cash' ? 'pending_cash' : 'paid',
          last4,
          brand,
          transactionRef: txRef,
        },
        status: 'confirmed',
        driverNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Immediately wipe card fields from memory
      setCardNumber('');
      setCardCvv('');
      setConfirmedCode(bookingCode);
      setConfirmedTxRef(txRef);
      setStep(3);
    } catch (error) {
      setErrorMsg('No se pudo registrar la reserva. Intentá nuevamente en unos segundos.');
      handleFirestoreError(error, OperationType.CREATE, 'bookings');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyWhatsapp = () => {
    const stopsLine =
      draft.waypoints && draft.waypoints.length > 0
        ? `\nParadas (${draft.waypoints.length}): ${draft.waypoints
            .map((w) => w.address.split(',')[0])
            .join(' → ')}`
        : '';
    const nightLine = draft.fareBreakdown.nightTariffApplied
      ? `\nTarifa nocturna (+${draft.fareBreakdown.nightTariffPercent ?? 0}%): ${formatArs(
          draft.fareBreakdown.nightSurchargeArs ?? 0
        )}`
      : '';
    const titleLine = draft.routeTitle ? `\nCircuito: ${draft.routeTitle}` : '';
    const summary = `Fedetelleva Bariloche · Reserva ${confirmedCode}\nVehículo: ${getLocalized(
      draft.service.name,
      lang
    )}${titleLine}\nOrigen: ${draft.origin.address}${stopsLine}\nDestino: ${
      draft.destination.address
    }${nightLine}\nTotal: ${formatArs(draft.fareBreakdown.totalArs)}\nComprobante: ${confirmedTxRef}`;
    void navigator.clipboard?.writeText(summary);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  const totalWithInstallments =
    paymentMethod === 'card' && installments === 3
      ? Math.round((draft.fareBreakdown.totalArs * 1.12) / 3)
      : draft.fareBreakdown.totalArs;

  return (
    <div className="ftl-modal-backdrop" role="dialog" aria-modal="true" aria-label={t.checkout.title}>
      <div className="ftl-modal ftl-checkout">
        <div className="ftl-modal__header">
          <div>
            <h3 className="ftl-modal__title">{t.checkout.title}</h3>
            <p className="ftl-meta-line">
              <span>{getLocalized(draft.service.name, lang)}</span>
              <span aria-hidden="true">·</span>
              <span className="ftl-mono">{formatArs(draft.fareBreakdown.totalArs)}</span>
              <span aria-hidden="true">·</span>
              <span className="ftl-mono">
                {draft.distanceKm} km / {draft.durationMin} min
              </span>
            </p>
          </div>
          <button type="button" className="ftl-icon-btn" onClick={onClose} aria-label={t.checkout.closeBtn}>
            <X size={20} />
          </button>
        </div>

        <div className="ftl-checkout__steps" aria-label="Progreso de reserva">
          <span className={`ftl-checkout__step${step === 1 ? ' ftl-checkout__step--active' : ''}`}>
            {t.checkout.stepPassenger}
          </span>
          <span aria-hidden="true">/</span>
          <span className={`ftl-checkout__step${step === 2 ? ' ftl-checkout__step--active' : ''}`}>
            {t.checkout.stepPayment}
          </span>
          <span aria-hidden="true">/</span>
          <span className={`ftl-checkout__step${step === 3 ? ' ftl-checkout__step--active' : ''}`}>
            {t.checkout.stepConfirmed}
          </span>
        </div>

        {step === 1 && (
          <form onSubmit={handleNextStep} className="ftl-modal__body">
            <div className="ftl-checkout__route-summary">
              {draft.routeTitle && (
                <div className="ftl-checkout__circuit-head">
                  <strong>{draft.routeTitle}</strong>
                  {draft.isLoop && <span className="ftl-meta-accent">· Circuito circular</span>}
                </div>
              )}
              <div className="ftl-checkout__route-line">
                <span>{draft.origin.address}</span>
                {draft.waypoints && draft.waypoints.length > 0 && (
                  <span className="ftl-meta-line">
                    → +{draft.waypoints.length} paradas →
                  </span>
                )}
                {(!draft.waypoints || draft.waypoints.length === 0) && <span aria-hidden="true">→</span>}
                <span>{draft.destination.address}</span>
              </div>
              {draft.fareBreakdown.nightTariffApplied && (
                <div className="ftl-meta-accent">
                  {t.quoter.nightActiveTitle} (+{draft.fareBreakdown.nightTariffPercent ?? 0}%):{' '}
                  {formatArs(draft.fareBreakdown.nightSurchargeArs ?? 0)}
                </div>
              )}
            </div>

            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="chk-name">
                {t.checkout.passengerName}
              </label>
              <input
                id="chk-name"
                type="text"
                className="ftl-input"
                value={passengerName}
                onChange={(e) => setPassengerName(e.target.value)}
                required
                maxLength={120}
              />
            </div>

            <div className="ftl-form-row">
              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="chk-phone">
                  {t.checkout.passengerPhone}
                  <HelpTip text={t.checkout.passengerPhoneHelp} />
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  className="ftl-input"
                  value={passengerPhone}
                  onChange={(e) => setPassengerPhone(e.target.value)}
                  placeholder="+54 9 294 ..."
                  required
                  maxLength={40}
                />
              </div>
              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="chk-pax">
                  {t.checkout.passengersCount}
                </label>
                <input
                  id="chk-pax"
                  type="number"
                  min={1}
                  max={draft.service.maxPassengers}
                  className="ftl-input"
                  value={passengers}
                  onChange={(e) => setPassengers(Number(e.target.value))}
                  required
                />
              </div>
            </div>

            {draft.serviceType === 'airport' && (
              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="chk-flight">
                  {t.checkout.flightNumber}
                  <HelpTip text={t.checkout.flightNumberHelp} />
                </label>
                <input
                  id="chk-flight"
                  type="text"
                  className="ftl-input"
                  value={flightNumber}
                  onChange={(e) => setFlightNumber(e.target.value)}
                  placeholder="AR 1672"
                  maxLength={32}
                />
              </div>
            )}

            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="chk-notes">
                {t.checkout.notesLabel}
              </label>
              <textarea
                id="chk-notes"
                rows={2}
                className="ftl-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={400}
              />
            </div>

            {errorMsg && <p className="ftl-form-error" role="alert">{errorMsg}</p>}

            <div className="ftl-modal__footer">
              <button type="button" className="ftl-button ftl-button--ghost" onClick={onClose}>
                {t.checkout.closeBtn}
              </button>
              <button type="submit" className="ftl-button ftl-button--primary">
                {t.checkout.continueToPay}
              </button>
            </div>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleConfirmBooking} className="ftl-modal__body">
            <div className="ftl-segmented ftl-checkout__methods">
              <button
                type="button"
                className={`ftl-segmented__btn${paymentMethod === 'card' ? ' ftl-segmented__btn--active' : ''}`}
                onClick={() => setPaymentMethod('card')}
              >
                <CreditCard size={15} aria-hidden="true" />
                <span>{t.checkout.methodCard}</span>
              </button>
              <button
                type="button"
                className={`ftl-segmented__btn${paymentMethod === 'mercadopago' ? ' ftl-segmented__btn--active' : ''}`}
                onClick={() => setPaymentMethod('mercadopago')}
              >
                <Smartphone size={15} aria-hidden="true" />
                <span>{t.checkout.methodMp}</span>
              </button>
              <button
                type="button"
                className={`ftl-segmented__btn${paymentMethod === 'cash' ? ' ftl-segmented__btn--active' : ''}`}
                onClick={() => setPaymentMethod('cash')}
              >
                <Banknote size={15} aria-hidden="true" />
                <span>{t.checkout.methodCash}</span>
              </button>
            </div>

            {paymentMethod === 'card' && (
              <div className="ftl-checkout__card-fields">
                <div className="ftl-field">
                  <label className="ftl-field__label" htmlFor="chk-card-num">
                    {t.checkout.cardNumber}
                    <HelpTip text={t.checkout.cardNumberHelp} />
                  </label>
                  <div className="ftl-input-suffix-wrap">
                    <input
                      id="chk-card-num"
                      type="text"
                      inputMode="numeric"
                      className="ftl-input ftl-mono"
                      value={cardNumber}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                        const spaced = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                        setCardNumber(spaced);
                      }}
                      placeholder="4532 0151 1283 0366"
                      required
                    />
                    {cardNumber.length >= 4 && (
                      <span className="ftl-input-suffix">{detectCardBrand(cardNumber)}</span>
                    )}
                  </div>
                </div>

                <div className="ftl-field">
                  <label className="ftl-field__label" htmlFor="chk-card-holder">
                    {t.checkout.cardHolder}
                  </label>
                  <input
                    id="chk-card-holder"
                    type="text"
                    className="ftl-input"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    required
                  />
                </div>

                <div className="ftl-form-row ftl-form-row--3">
                  <div className="ftl-field">
                    <label className="ftl-field__label" htmlFor="chk-exp">
                      {t.checkout.cardExpiry}
                    </label>
                    <input
                      id="chk-exp"
                      type="text"
                      className="ftl-input ftl-mono"
                      placeholder="09/28"
                      value={cardExpiry}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
                        setCardExpiry(raw.length > 2 ? `${raw.slice(0, 2)}/${raw.slice(2)}` : raw);
                      }}
                      required
                    />
                  </div>
                  <div className="ftl-field">
                    <label className="ftl-field__label" htmlFor="chk-cvv">
                      {t.checkout.cardCvv}
                    </label>
                    <input
                      id="chk-cvv"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      className="ftl-input ftl-mono"
                      placeholder="123"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      required
                    />
                  </div>
                  <div className="ftl-field">
                    <label className="ftl-field__label" htmlFor="chk-dni">
                      {t.checkout.cardDni}
                    </label>
                    <input
                      id="chk-dni"
                      type="text"
                      className="ftl-input ftl-mono"
                      placeholder="32456789"
                      value={cardDni}
                      onChange={(e) => setCardDni(e.target.value.slice(0, 16))}
                      required
                    />
                  </div>
                </div>

                <div className="ftl-field">
                  <label className="ftl-field__label" htmlFor="chk-inst">
                    {t.checkout.installmentsLabel}
                  </label>
                  <select
                    id="chk-inst"
                    className="ftl-input"
                    value={installments}
                    onChange={(e) => setInstallments(Number(e.target.value) as 1 | 3)}
                  >
                    <option value={1}>
                      {t.checkout.installment1} · {formatArs(draft.fareBreakdown.totalArs)}
                    </option>
                    <option value={3}>
                      {t.checkout.installment3} · 3 × {formatArs(totalWithInstallments)}
                    </option>
                  </select>
                </div>
              </div>
            )}

            {paymentMethod === 'mercadopago' && (
              <div className="ftl-checkout__alt-pay">
                <p>{t.checkout.mpInstruction}</p>
                <div className="ftl-checkout__mp-box">
                  <span className="ftl-meta-line">{t.checkout.mpReference}</span>
                  <strong className="ftl-mono">FEDETELLEVA.BARILOCHE.MP</strong>
                  <span className="ftl-mono">{formatArs(draft.fareBreakdown.totalArs)}</span>
                </div>
              </div>
            )}

            {paymentMethod === 'cash' && (
              <div className="ftl-checkout__alt-pay">
                <p>{t.checkout.cashInstruction}</p>
                <div className="ftl-checkout__mp-box">
                  <span className="ftl-meta-line">{t.quoter.totalLabel}</span>
                  <strong className="ftl-mono">{formatArs(draft.fareBreakdown.totalArs)}</strong>
                </div>
              </div>
            )}

            {!user && (
              <p className="ftl-meta-line ftl-checkout__auth-note">
                <ShieldCheck size={15} aria-hidden="true" />
                <span>{t.checkout.signInRequiredHint}</span>
              </p>
            )}

            {errorMsg && <p className="ftl-form-error" role="alert">{errorMsg}</p>}

            <div className="ftl-modal__footer">
              <button
                type="button"
                className="ftl-button ftl-button--ghost"
                onClick={() => setStep(1)}
              >
                {t.checkout.backBtn}
              </button>
              <button
                type="submit"
                className="ftl-button ftl-button--primary"
                disabled={submitting}
              >
                <ShieldCheck size={16} aria-hidden="true" />
                <span>{submitting ? t.checkout.processing : t.checkout.confirmAndPay}</span>
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <div className="ftl-modal__body ftl-checkout__confirmed">
            <CheckCircle2 size={44} className="ftl-checkout__confirmed-icon" aria-hidden="true" />
            <h4>{t.checkout.confirmedTitle}</h4>
            <div className="ftl-checkout__receipt">
              <div>
                <span className="ftl-meta-line">{t.checkout.bookingCodeTitle}</span>
                <strong className="ftl-mono">{confirmedCode}</strong>
              </div>
              <div>
                <span className="ftl-meta-line">{t.checkout.paymentRefTitle}</span>
                <strong className="ftl-mono">{confirmedTxRef}</strong>
              </div>
              <div>
                <span className="ftl-meta-line">{t.quoter.totalLabel}</span>
                <strong className="ftl-mono">{formatArs(draft.fareBreakdown.totalArs)}</strong>
              </div>
            </div>
            <div className="ftl-checkout__confirmed-actions">
              <button
                type="button"
                className="ftl-button ftl-button--secondary"
                onClick={handleCopyWhatsapp}
              >
                <Copy size={15} aria-hidden="true" />
                <span>{copied ? t.checkout.copied : t.checkout.copyWhatsapp}</span>
              </button>
              <button
                type="button"
                className="ftl-button ftl-button--primary"
                onClick={() => {
                  onClose();
                  onOpenMyTrips();
                }}
              >
                {t.checkout.viewMyTrips}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
