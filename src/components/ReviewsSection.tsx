import React, { useMemo, useState } from 'react';
import { Star, MessageSquarePlus } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { getLocalized } from '../data/i18n';
import { HelpTip } from './HelpTip';
import type { HomeBlockConfig, ServiceCategory } from '../types';

interface ReviewsSectionProps {
  blockConfig?: HomeBlockConfig;
}

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({ blockConfig }) => {
  const { lang, t, user, userProfile, loginWithGoogle, approvedReviews, myReviews, myBookings } =
    useApp();

  const [showForm, setShowForm] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [bookingCode, setBookingCode] = useState('');
  const [serviceCategory, setServiceCategory] = useState<ServiceCategory>('airport');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const averageRating = useMemo(() => {
    if (approvedReviews.length === 0) return '5.0';
    const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / approvedReviews.length).toFixed(1);
  }, [approvedReviews]);

  const myPendingReviews = useMemo(
    () => myReviews.filter((r) => r.status === 'pending'),
    [myReviews]
  );

  const handleOpenForm = async () => {
    if (!user) {
      const signed = await loginWithGoogle();
      if (!signed) return;
      setAuthorName(signed.displayName || '');
    } else {
      setAuthorName(userProfile?.displayName || user.displayName || '');
    }
    if (myBookings[0]?.bookingCode) {
      setBookingCode(myBookings[0].bookingCode);
      setServiceCategory(myBookings[0].serviceType);
    }
    setSubmittedNotice(false);
    setErrorMsg(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);
    if (userProfile?.blocked) {
      setErrorMsg('Tu cuenta no está habilitada para publicar opiniones.');
      return;
    }
    if (authorName.trim().length < 2) {
      setErrorMsg('Ingresá tu nombre visible.');
      return;
    }
    if (comment.trim().length < 8) {
      setErrorMsg('Escribí al menos 8 caracteres contando tu experiencia.');
      return;
    }

    setSubmitting(true);
    try {
      const reviewId = `rev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      await setDoc(doc(db, 'reviews', reviewId), {
        userId: user.uid,
        authorName: authorName.trim().slice(0, 100),
        bookingCode: bookingCode.trim().toUpperCase().slice(0, 20),
        serviceCategory,
        rating,
        comment: comment.trim().slice(0, 800),
        language: lang,
        status: 'pending', // Strictly enforced by Firestore rules
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setComment('');
      setSubmittedNotice(true);
      setShowForm(false);
    } catch (error) {
      setErrorMsg('No se pudo enviar tu opinión. Verificá tu conexión e intentá nuevamente.');
      handleFirestoreError(error, OperationType.CREATE, 'reviews');
    } finally {
      setSubmitting(false);
    }
  };

  const categoryLabel = (cat: ServiceCategory) => {
    if (cat === 'airport') return t.common.categoryAirport;
    if (cat === 'excursion') return t.common.categoryExcursion;
    return t.common.categoryUrban;
  };

  const eyebrowText =
    (blockConfig?.eyebrow && getLocalized(blockConfig.eyebrow, lang)) || t.reviews.eyebrow;
  const titleText =
    (blockConfig?.title && getLocalized(blockConfig.title, lang)) || t.reviews.title;
  const leadText =
    (blockConfig?.lead && getLocalized(blockConfig.lead, lang)) || t.reviews.lead;

  return (
    <section id="opiniones" className="ftl-section ftl-reviews">
      <div className="ftl-container">
        <div className="ftl-reviews__header-row">
          <header className="ftl-section__header ftl-section__header--flush">
            {eyebrowText && <span className="ftl-section__eyebrow">{eyebrowText}</span>}
            <h2 className="ftl-section__title">{titleText}</h2>
            {leadText && <p className="ftl-section__lead">{leadText}</p>}
          </header>

          <div className="ftl-reviews__summary">
            <div className="ftl-reviews__score-block">
              <strong className="ftl-reviews__score ftl-mono">{averageRating}</strong>
              <span className="ftl-meta-line">
                {t.reviews.averageLabel} · {approvedReviews.length}
              </span>
            </div>
            <button
              type="button"
              className="ftl-button ftl-button--secondary"
              onClick={() => void handleOpenForm()}
            >
              <MessageSquarePlus size={16} aria-hidden="true" />
              <span>{user ? t.reviews.writeReviewCta : t.reviews.signInToReview}</span>
            </button>
          </div>
        </div>

        {submittedNotice && (
          <p className="ftl-inline-status ftl-inline-status--success" role="status">
            {t.reviews.pendingNotice}
          </p>
        )}

        {showForm && user && (
          <form onSubmit={handleSubmit} className="ftl-reviews__form">
            <h3 className="ftl-reviews__form-title">{t.reviews.formTitle}</h3>
            <div className="ftl-form-row ftl-form-row--3">
              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="rev-author">
                  {t.reviews.authorLabel}
                </label>
                <input
                  id="rev-author"
                  type="text"
                  className="ftl-input"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  maxLength={100}
                  required
                />
              </div>

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="rev-code">
                  {t.reviews.bookingCodeLabel}
                  <HelpTip text={t.reviews.bookingCodeHelp} />
                </label>
                <input
                  id="rev-code"
                  type="text"
                  className="ftl-input ftl-mono"
                  placeholder="FTL-XXXXXX"
                  value={bookingCode}
                  onChange={(e) => setBookingCode(e.target.value)}
                  maxLength={20}
                />
              </div>

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="rev-cat">
                  {t.reviews.categoryLabel}
                </label>
                <select
                  id="rev-cat"
                  className="ftl-input"
                  value={serviceCategory}
                  onChange={(e) => setServiceCategory(e.target.value as ServiceCategory)}
                >
                  <option value="urban">{t.common.categoryUrban}</option>
                  <option value="airport">{t.common.categoryAirport}</option>
                  <option value="excursion">{t.common.categoryExcursion}</option>
                </select>
              </div>
            </div>

            <div className="ftl-field">
              <span className="ftl-field__label">{t.reviews.ratingLabel}</span>
              <div className="ftl-star-picker" role="radiogroup" aria-label={t.reviews.ratingLabel}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`ftl-star-picker__btn${star <= rating ? ' ftl-star-picker__btn--active' : ''}`}
                    onClick={() => setRating(star)}
                    aria-label={`${star} estrellas`}
                  >
                    <Star size={20} fill={star <= rating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            </div>

            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="rev-comment">
                {t.reviews.commentLabel}
                <HelpTip text={t.reviews.commentHelp} />
              </label>
              <textarea
                id="rev-comment"
                rows={3}
                className="ftl-input"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                minLength={8}
                maxLength={800}
                required
              />
            </div>

            {errorMsg && <p className="ftl-form-error" role="alert">{errorMsg}</p>}

            <div className="ftl-reviews__form-actions">
              <button
                type="button"
                className="ftl-button ftl-button--ghost"
                onClick={() => setShowForm(false)}
              >
                {t.admin.cancel}
              </button>
              <button
                type="submit"
                className="ftl-button ftl-button--primary"
                disabled={submitting}
              >
                {submitting ? t.reviews.submitting : t.reviews.submitReview}
              </button>
            </div>
          </form>
        )}

        {myPendingReviews.length > 0 && (
          <div className="ftl-reviews__my-pending">
            {myPendingReviews.map((rev) => (
              <div key={rev.id} className="ftl-review-card ftl-review-card--pending">
                <p className="ftl-meta-line">
                  <span className="ftl-meta-accent">{t.reviews.yourPendingLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{categoryLabel(rev.serviceCategory)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="ftl-mono">{rev.rating}/5</span>
                </p>
                <p className="ftl-review-card__comment">“{rev.comment}”</p>
              </div>
            ))}
          </div>
        )}

        {approvedReviews.length === 0 ? (
          <p className="ftl-empty-state">{t.reviews.emptyApproved}</p>
        ) : (
          <div className="ftl-reviews__grid">
            {approvedReviews.map((rev) => (
              <article key={rev.id} className="ftl-review-card">
                <div className="ftl-review-card__stars" aria-label={`${rev.rating} de 5 estrellas`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={15}
                      fill={n <= rev.rating ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  ))}
                  <span className="ftl-mono ftl-review-card__num">{rev.rating}.0</span>
                </div>
                <p className="ftl-review-card__comment">“{rev.comment}”</p>
                <footer className="ftl-meta-line">
                  <strong>{rev.authorName}</strong>
                  <span aria-hidden="true">·</span>
                  <span>{categoryLabel(rev.serviceCategory)}</span>
                  {rev.bookingCode && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="ftl-mono">{rev.bookingCode}</span>
                    </>
                  )}
                </footer>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
