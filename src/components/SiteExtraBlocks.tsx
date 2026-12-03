import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  CreditCard,
  MapPin,
  MessageCircle,
  Plane,
  ShieldCheck,
  Snowflake,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_EXTRA_BLOCKS, DEFAULT_SPLIT_MEDIA } from '../data/defaults';
import { getLocalized } from '../data/i18n';
import { sanitizeRichHtml } from '../utils/richText';
import { SmartImage } from './SmartImage';
import type { FeatureIconKey, HomeBlockConfig, SiteBlockDocument } from '../types';

interface BlockSectionProps {
  blockConfig?: HomeBlockConfig;
  blockData?: SiteBlockDocument;
  anchorId?: string;
}

function resolveTintClass(blockConfig?: HomeBlockConfig, blockData?: SiteBlockDocument, defaultTint = false): string {
  const isTinted = blockConfig?.tintBg ?? blockData?.tintBg ?? defaultTint;
  return isTinted ? 'ftl-section ftl-section--tinted' : 'ftl-section';
}

function renderFeatureIcon(icon: FeatureIconKey) {
  switch (icon) {
    case 'map':
      return <MapPin size={22} aria-hidden="true" />;
    case 'snowflake':
      return <Snowflake size={22} aria-hidden="true" />;
    case 'plane':
      return <Plane size={22} aria-hidden="true" />;
    case 'clock':
      return <Clock size={22} aria-hidden="true" />;
    case 'credit-card':
      return <CreditCard size={22} aria-hidden="true" />;
    case 'shield':
    default:
      return <ShieldCheck size={22} aria-hidden="true" />;
  }
}

export const FeaturesSection: React.FC<BlockSectionProps> = ({
  blockConfig,
  blockData,
  anchorId = 'ventajas',
}) => {
  const { lang, siteContent } = useApp();
  const items = (
    blockData?.featureItems ??
    siteContent.extraBlocks?.featureItems ??
    DEFAULT_EXTRA_BLOCKS.featureItems
  ).filter((it) => it.active);

  if (items.length === 0) return null;

  const eyebrow = blockConfig?.eyebrow ? getLocalized(blockConfig.eyebrow, lang) : '';
  const title = blockConfig?.title ? getLocalized(blockConfig.title, lang) : '';
  const lead = blockConfig?.lead ? getLocalized(blockConfig.lead, lang) : '';

  return (
    <section id={anchorId} className={resolveTintClass(blockConfig, blockData, true)}>
      <div className="ftl-container">
        {(eyebrow || title || lead) && (
          <header className="ftl-section__header">
            {eyebrow && <span className="ftl-section__eyebrow">{eyebrow}</span>}
            {title && <h2 className="ftl-section__title">{title}</h2>}
            {lead && <p className="ftl-section__lead">{lead}</p>}
          </header>
        )}

        <div className="ftl-features-grid">
          {items.map((item) => (
            <article key={item.id} className="ftl-feature-card">
              <div className="ftl-feature-card__icon">{renderFeatureIcon(item.icon)}</div>
              <h3 className="ftl-feature-card__title">{getLocalized(item.title, lang)}</h3>
              <p className="ftl-feature-card__desc">{getLocalized(item.description, lang)}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export const FaqSection: React.FC<BlockSectionProps> = ({
  blockConfig,
  blockData,
  anchorId = 'preguntas',
}) => {
  const { lang, siteContent } = useApp();
  const items = (
    blockData?.faqItems ??
    siteContent.extraBlocks?.faqItems ??
    DEFAULT_EXTRA_BLOCKS.faqItems
  ).filter((it) => it.active);
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  if (items.length === 0) return null;

  const eyebrow = blockConfig?.eyebrow ? getLocalized(blockConfig.eyebrow, lang) : '';
  const title = blockConfig?.title ? getLocalized(blockConfig.title, lang) : '';
  const lead = blockConfig?.lead ? getLocalized(blockConfig.lead, lang) : '';

  return (
    <section id={anchorId} className={resolveTintClass(blockConfig, blockData, false)}>
      <div className="ftl-container">
        {(eyebrow || title || lead) && (
          <header className="ftl-section__header">
            {eyebrow && <span className="ftl-section__eyebrow">{eyebrow}</span>}
            {title && <h2 className="ftl-section__title">{title}</h2>}
            {lead && <p className="ftl-section__lead">{lead}</p>}
          </header>
        )}

        <div className="ftl-faq-list">
          {items.map((item) => {
            const isOpen = openId === item.id;
            return (
              <article
                key={item.id}
                className={`ftl-faq-item${isOpen ? ' ftl-faq-item--open' : ''}`}
              >
                <button
                  type="button"
                  className="ftl-faq-item__trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                >
                  <span>{getLocalized(item.question, lang)}</span>
                  <ChevronDown size={18} className="ftl-faq-item__chevron" aria-hidden="true" />
                </button>
                {isOpen && (
                  <div className="ftl-faq-item__body">
                    <p>{getLocalized(item.answer, lang)}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

interface CtaBannerProps extends BlockSectionProps {
  onJumpToSection: (sectionId: string) => void;
}

export const CtaBannerSection: React.FC<CtaBannerProps> = ({
  blockConfig,
  blockData,
  anchorId = 'destacado',
  onJumpToSection,
}) => {
  const { lang, siteContent } = useApp();
  const banner =
    blockData?.ctaBanner ?? siteContent.extraBlocks?.ctaBanner ?? DEFAULT_EXTRA_BLOCKS.ctaBanner;

  const eyebrow =
    (blockConfig?.eyebrow && getLocalized(blockConfig.eyebrow, lang)) ||
    getLocalized(banner.eyebrow, lang);
  const title =
    (blockConfig?.title && getLocalized(blockConfig.title, lang)) ||
    getLocalized(banner.title, lang);
  const body =
    getLocalized(banner.body, lang) ||
    (blockConfig?.lead ? getLocalized(blockConfig.lead, lang) : '');
  const buttonLabel = getLocalized(banner.buttonLabel, lang);
  const cleanWa = (siteContent.contact.whatsapp || '').replace(/\D/g, '');

  return (
    <section id={anchorId} className={resolveTintClass(blockConfig, blockData, false)}>
      <div className="ftl-container">
        <div className="ftl-cta-banner">
          <div className="ftl-cta-banner__copy">
            {eyebrow && <span className="ftl-section__eyebrow">{eyebrow}</span>}
            {title && <h2 className="ftl-cta-banner__title">{title}</h2>}
            {body && <p className="ftl-cta-banner__body">{body}</p>}
          </div>
          {buttonLabel && (
            <div className="ftl-cta-banner__action">
              {banner.actionType === 'whatsapp' && cleanWa ? (
                <a
                  href={`https://wa.me/${cleanWa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ftl-button ftl-button--primary"
                >
                  <MessageCircle size={17} aria-hidden="true" />
                  <span>{buttonLabel}</span>
                </a>
              ) : (
                <button
                  type="button"
                  className="ftl-button ftl-button--primary"
                  onClick={() =>
                    onJumpToSection(banner.actionType === 'routes' ? 'rutas' : 'cotizador')
                  }
                >
                  <span>{buttonLabel}</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export const CustomContentSection: React.FC<BlockSectionProps> = ({
  blockConfig,
  blockData,
  anchorId = 'info-extra',
}) => {
  const { lang, siteContent } = useApp();
  const customBody =
    blockData?.customBody ??
    siteContent.extraBlocks?.customBlock?.body ??
    DEFAULT_EXTRA_BLOCKS.customBlock.body;
  const html = sanitizeRichHtml(getLocalized(customBody, lang));

  const eyebrow = blockConfig?.eyebrow ? getLocalized(blockConfig.eyebrow, lang) : '';
  const title = blockConfig?.title ? getLocalized(blockConfig.title, lang) : '';
  const lead = blockConfig?.lead ? getLocalized(blockConfig.lead, lang) : '';

  if (!html && !title) return null;

  return (
    <section id={anchorId} className={resolveTintClass(blockConfig, blockData, true)}>
      <div className="ftl-container">
        {(eyebrow || title || lead) && (
          <header className="ftl-section__header">
            {eyebrow && <span className="ftl-section__eyebrow">{eyebrow}</span>}
            {title && <h2 className="ftl-section__title">{title}</h2>}
            {lead && <p className="ftl-section__lead">{lead}</p>}
          </header>
        )}
        {html && (
          <div
            className="ftl-custom-block ftl-richtext"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )}
      </div>
    </section>
  );
};

interface SplitMediaProps extends BlockSectionProps {
  onJumpToSection: (sectionId: string) => void;
}

export const SplitMediaSection: React.FC<SplitMediaProps> = ({
  blockConfig,
  blockData,
  anchorId = 'media-destacado',
  onJumpToSection,
}) => {
  const { lang, siteContent, resolveMediaUrl } = useApp();
  const split = blockData?.splitMedia ?? DEFAULT_SPLIT_MEDIA;

  const eyebrow = blockConfig?.eyebrow ? getLocalized(blockConfig.eyebrow, lang) : '';
  const title = blockConfig?.title ? getLocalized(blockConfig.title, lang) : '';
  const lead = blockConfig?.lead ? getLocalized(blockConfig.lead, lang) : '';
  const bodyHtml = sanitizeRichHtml(getLocalized(split.body, lang));
  const buttonLabel = getLocalized(split.buttonLabel, lang).trim();
  const imgSrc = resolveMediaUrl(split.imageMediaId, split.imageUrl);
  const imgAlt = getLocalized(split.imageAlt, lang) || title || siteContent.siteName;

  if (!bodyHtml && !imgSrc && !title) return null;

  return (
    <section id={anchorId} className={resolveTintClass(blockConfig, blockData, false)}>
      <div className="ftl-container">
        {(eyebrow || title || lead) && (
          <header className="ftl-section__header">
            {eyebrow && <span className="ftl-section__eyebrow">{eyebrow}</span>}
            {title && <h2 className="ftl-section__title">{title}</h2>}
            {lead && <p className="ftl-section__lead">{lead}</p>}
          </header>
        )}

        <div
          className={`ftl-split-block${
            split.imagePosition === 'left' ? ' ftl-split-block--reverse' : ''
          }`}
        >
          <div className="ftl-split-block__content">
            {bodyHtml && (
              <div
                className="ftl-richtext"
                dangerouslySetInnerHTML={{ __html: bodyHtml }}
              />
            )}
            {buttonLabel && (
              <div className="ftl-split-block__action">
                <button
                  type="button"
                  className="ftl-button ftl-button--primary"
                  onClick={() => onJumpToSection('cotizador')}
                >
                  <span>{buttonLabel}</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {imgSrc && (
            <div className="ftl-split-block__media">
              <SmartImage
                src={imgSrc}
                alt={imgAlt}
                className="ftl-split-block__img"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
