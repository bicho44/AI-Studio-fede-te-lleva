import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalized } from '../data/i18n';
import { normalizeRichTextInput, sanitizeRichHtml } from '../utils/richText';
import { SmartImage } from './SmartImage';
import type { CmsPage, CmsSection, HomeBlockConfig } from '../types';

interface EditorialSectionsProps {
  blockConfig?: HomeBlockConfig;
  selectedSectionSlug?: string | null;
}

export const EditorialSections: React.FC<EditorialSectionsProps> = ({
  blockConfig,
  selectedSectionSlug,
}) => {
  const {
    lang,
    t,
    sections,
    pages,
    resolveMediaUrl,
    navigate,
    activeEditorialPage,
    setActiveEditorialPage,
  } = useApp();

  const publishedSections = useMemo(
    () => sections.filter((s) => s.status === 'published').sort((a, b) => a.sortOrder - b.sortOrder),
    [sections]
  );

  const publishedPages = useMemo(
    () => pages.filter((p) => p.status === 'published').sort((a, b) => a.sortOrder - b.sortOrder),
    [pages]
  );

  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');

  useEffect(() => {
    if (!selectedSectionSlug) return;
    const match = publishedSections.find((s) => s.slug === selectedSectionSlug);
    if (match) {
      setSelectedSectionId(match.id);
    }
  }, [selectedSectionSlug, publishedSections]);

  const sectionMap = useMemo<Record<string, CmsSection>>(() => {
    const map: Record<string, CmsSection> = {};
    for (const sec of publishedSections) map[sec.id] = sec;
    return map;
  }, [publishedSections]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    publishedPages.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [publishedPages]);

  const tags = useMemo(() => {
    const set = new Set<string>();
    publishedPages.forEach((p) => {
      p.tags.forEach((tg) => {
        if (tg) set.add(tg);
      });
    });
    return Array.from(set);
  }, [publishedPages]);

  const filteredPages = useMemo(() => {
    return publishedPages.filter((pg) => {
      if (!sectionMap[pg.sectionId]) return false;
      if (selectedSectionId !== 'all' && pg.sectionId !== selectedSectionId) return false;
      if (selectedCategory !== 'all' && pg.category !== selectedCategory) return false;
      if (selectedTag !== 'all' && !pg.tags.includes(selectedTag)) return false;
      return true;
    });
  }, [publishedPages, sectionMap, selectedSectionId, selectedCategory, selectedTag]);

  const handleOpenPage = (page: CmsPage) => {
    const sec = sectionMap[page.sectionId];
    setActiveEditorialPage(page);
    if (sec) {
      navigate(`/area/${sec.slug}/${page.slug}`);
    }
  };

  const handleClosePage = () => {
    setActiveEditorialPage(null);
    navigate('/');
  };

  if (publishedSections.length === 0) return null;

  if (activeEditorialPage) {
    const parentSec = sectionMap[activeEditorialPage.sectionId];
    const heroImg = resolveMediaUrl(activeEditorialPage.imageMediaId, activeEditorialPage.imageUrl);
    const safeHtml = sanitizeRichHtml(
      normalizeRichTextInput(getLocalized(activeEditorialPage.body, lang))
    );

    return (
      <section className="ftl-section ftl-editorial-reader">
        <div className="ftl-container ftl-editorial-reader__wrap">
          <button
            type="button"
            className="ftl-button ftl-button--ghost ftl-button--sm"
            onClick={handleClosePage}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{t.editorial.backToList}</span>
          </button>

          <header className="ftl-editorial-reader__header">
            <p className="ftl-meta-line">
              {parentSec && <span>{getLocalized(parentSec.title, lang)}</span>}
              {parentSec && <span aria-hidden="true">·</span>}
              <span>{activeEditorialPage.category}</span>
              {activeEditorialPage.tags.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{activeEditorialPage.tags.join(' / ')}</span>
                </>
              )}
            </p>
            <h1 className="ftl-editorial-reader__title">
              {getLocalized(activeEditorialPage.title, lang)}
            </h1>
            <p className="ftl-editorial-reader__excerpt">
              {getLocalized(activeEditorialPage.excerpt, lang)}
            </p>
          </header>

          {heroImg && (
            <div className="ftl-editorial-reader__media">
              <SmartImage
                src={heroImg}
                alt={getLocalized(activeEditorialPage.title, lang)}
                className="ftl-editorial-reader__img"
              />
            </div>
          )}

          <div
            className="ftl-editorial-reader__body ftl-richtext"
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />
        </div>
      </section>
    );
  }

  const eyebrowText = (blockConfig?.eyebrow && getLocalized(blockConfig.eyebrow, lang)) || t.editorial.eyebrow;
  const titleText = (blockConfig?.title && getLocalized(blockConfig.title, lang)) || t.editorial.title;
  const leadText = (blockConfig?.lead && getLocalized(blockConfig.lead, lang)) || t.editorial.lead;

  return (
    <section id="contenidos" className="ftl-section ftl-editorial">
      <div className="ftl-container">
        <header className="ftl-section__header">
          {eyebrowText && <span className="ftl-section__eyebrow">{eyebrowText}</span>}
          <h2 className="ftl-section__title">{titleText}</h2>
          {leadText && <p className="ftl-section__lead">{leadText}</p>}
        </header>

        <div className="ftl-editorial__filters">
          <div className="ftl-segmented" role="tablist" aria-label="Áreas de contenido">
            <button
              type="button"
              className={`ftl-segmented__btn${selectedSectionId === 'all' ? ' ftl-segmented__btn--active' : ''}`}
              onClick={() => setSelectedSectionId('all')}
            >
              {t.editorial.allCategories}
            </button>
            {publishedSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                className={`ftl-segmented__btn${selectedSectionId === sec.id ? ' ftl-segmented__btn--active' : ''}`}
                onClick={() => setSelectedSectionId(sec.id)}
              >
                {getLocalized(sec.title, lang)}
              </button>
            ))}
          </div>

          {(categories.length > 1 || tags.length > 0) && (
            <div className="ftl-editorial__subfilters">
              {categories.length > 1 && (
                <select
                  aria-label={t.editorial.allCategories}
                  className="ftl-input ftl-input--compact"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="all">{t.editorial.allCategories}</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}

              {tags.length > 0 && (
                <div className="ftl-editorial__tags">
                  <button
                    type="button"
                    className={`ftl-filter-btn${selectedTag === 'all' ? ' ftl-filter-btn--active' : ''}`}
                    onClick={() => setSelectedTag('all')}
                  >
                    {t.editorial.allTags}
                  </button>
                  {tags.map((tg) => (
                    <button
                      key={tg}
                      type="button"
                      className={`ftl-filter-btn${selectedTag === tg ? ' ftl-filter-btn--active' : ''}`}
                      onClick={() => setSelectedTag(tg)}
                    >
                      #{tg}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {filteredPages.length === 0 ? (
          <p className="ftl-empty-state">{t.editorial.emptyPages}</p>
        ) : (
          <div className="ftl-editorial__grid">
            {filteredPages.map((pg) => {
              const sec = sectionMap[pg.sectionId];
              const imgUrl = resolveMediaUrl(pg.imageMediaId, pg.imageUrl);
              return (
                <article key={pg.id} className="ftl-editorial-card">
                  <div className="ftl-editorial-card__media">
                    <SmartImage
                      src={imgUrl}
                      alt={getLocalized(pg.title, lang)}
                      className="ftl-editorial-card__img"
                    />
                  </div>
                  <div className="ftl-editorial-card__content">
                    <p className="ftl-meta-line">
                      <span>{sec ? getLocalized(sec.title, lang) : ''}</span>
                      <span aria-hidden="true">·</span>
                      <span>{pg.category}</span>
                      {pg.tags.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{pg.tags.slice(0, 3).join(' / ')}</span>
                        </>
                      )}
                    </p>
                    <h3 className="ftl-editorial-card__title">{getLocalized(pg.title, lang)}</h3>
                    <p className="ftl-editorial-card__excerpt">{getLocalized(pg.excerpt, lang)}</p>
                    <button
                      type="button"
                      className="ftl-link-btn"
                      onClick={() => handleOpenPage(pg)}
                    >
                      <span>{t.editorial.readPage}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
