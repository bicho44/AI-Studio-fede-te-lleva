import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useApp } from '../../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import {
  createDefaultSiteBlock,
  DEFAULT_EXTRA_BLOCKS,
  DEFAULT_HOME_LAYOUT,
  DEFAULT_SPLIT_MEDIA,
} from '../../data/defaults';
import { buildSiteContentPayload } from '../../utils/siteContentPayload';
import { sanitizeRichHtml } from '../../utils/richText';
import { HelpTip } from '../HelpTip';
import { MediaPickerField } from './MediaPickerField';
import { RichTextEditor } from './RichTextEditor';
import type {
  DynamicBlockType,
  ExtraBlocksContent,
  FaqItem,
  FeatureIconKey,
  FeatureItem,
  HomeBlockConfig,
  HomeBlockKey,
  LangCode,
  LocalizedText,
  SiteBlockDocument,
} from '../../types';

const CORE_KEYS = new Set<HomeBlockKey>([
  'hero',
  'quoter',
  'services',
  'routes',
  'editorial',
  'reviews',
]);

function isDynamicBlockKey(key: HomeBlockKey): key is DynamicBlockType {
  return (
    key === 'features' ||
    key === 'faq' ||
    key === 'ctaBanner' ||
    key === 'customBlock' ||
    key === 'splitMedia'
  );
}

const BLOCK_META: Record<
  HomeBlockKey,
  {
    name: string;
    badge: string;
    summary: string;
    defaultAnchor: string;
    supportsHeadings: boolean;
    hasContentEditor?: boolean;
  }
> = {
  hero: {
    name: 'Portada Principal (Hero)',
    badge: 'Fijo',
    summary: 'Titular principal, fotografía destacada y accesos rápidos. Los textos se editan en Marca y SEO.',
    defaultAnchor: 'Inicio',
    supportsHeadings: false,
  },
  quoter: {
    name: 'Cotizador en vivo + Mapa de Bariloche',
    badge: 'Sistema',
    summary: 'Buscador de origen/destino con Google Maps, circuitos multi-parada, tarifa nocturna y reserva online.',
    defaultAnchor: '#cotizador',
    supportsHeadings: true,
  },
  services: {
    name: 'Servicios y Flota',
    badge: 'Sistema',
    summary: 'Grilla editorial de categorías de vehículos y tarifas base configuradas en Servicios.',
    defaultAnchor: '#servicios',
    supportsHeadings: true,
  },
  routes: {
    name: 'Rutas Destacadas y Excursiones',
    badge: 'Sistema',
    summary: 'Tarjetas de traslados emblemáticos y circuitos (BRC, Catedral, Circuito Chico, Villa La Angostura).',
    defaultAnchor: '#rutas',
    supportsHeadings: true,
  },
  features: {
    name: 'Ventajas y Diferenciales (Grilla de tarjetas)',
    badge: 'Tarjetas',
    summary: 'Tarjetas destacadas con íconos para explicar beneficios clave (tarifa cerrada, nieve, vuelos 24 hs).',
    defaultAnchor: '#ventajas',
    supportsHeadings: true,
    hasContentEditor: true,
  },
  faq: {
    name: 'Preguntas Frecuentes (FAQ acordeón)',
    badge: 'FAQ',
    summary: 'Bloque desplegable de preguntas y respuestas sobre vuelos BRC, equipaje de esquí, pagos y circuitos.',
    defaultAnchor: '#preguntas',
    supportsHeadings: true,
    hasContentEditor: true,
  },
  ctaBanner: {
    name: 'Banner Destacado (Llamado a la acción)',
    badge: 'Banner CTA',
    summary: 'Bloque destacado con título, mensaje y botón directo al cotizador, rutas o WhatsApp.',
    defaultAnchor: '#destacado',
    supportsHeadings: true,
    hasContentEditor: true,
  },
  customBlock: {
    name: 'Bloque Editorial Libre (HTML enriquecido)',
    badge: 'Libre HTML',
    summary: 'Sección flexible con editor visual (H2/H3/H4, negritas, listas, citas y enlaces) en la portada.',
    defaultAnchor: '#info-extra',
    supportsHeadings: true,
    hasContentEditor: true,
  },
  splitMedia: {
    name: 'Bloque Imagen + Texto',
    badge: 'Imagen + Texto',
    summary: 'Sección en dos columnas combinando una foto de la Mediateca (izquierda o derecha) y texto con botón.',
    defaultAnchor: '#bloque-media',
    supportsHeadings: true,
    hasContentEditor: true,
  },
  editorial: {
    name: 'Áreas Editoriales del CMS',
    badge: 'Sistema',
    summary: 'Muestra las Áreas y Páginas publicadas (Quiénes somos, Historia, Guías, etc.) con filtros por categoría y tags.',
    defaultAnchor: '#contenidos',
    supportsHeadings: true,
  },
  reviews: {
    name: 'Opiniones de Pasajeros',
    badge: 'Sistema',
    summary: 'Calificación promedio, comentarios aprobados y formulario para enviar nuevas reseñas.',
    defaultAnchor: '#opiniones',
    supportsHeadings: true,
  },
};

const NEW_BLOCK_TEMPLATE_COPY: Record<
  DynamicBlockType,
  { eyebrow: LocalizedText; title: LocalizedText; lead: LocalizedText }
> = {
  faq: {
    eyebrow: { es: 'Consultas frecuentes', pt: 'Dúvidas frequentes', en: 'Common questions' },
    title: { es: 'Nuevo bloque de preguntas frecuentes', pt: 'Novo bloco de perguntas', en: 'New FAQ section' },
    lead: { es: 'Respuestas claras para organizar tu traslado por Bariloche.', pt: 'Respostas claras para sua viagem em Bariloche.', en: 'Clear answers to plan your Bariloche transfer.' },
  },
  features: {
    eyebrow: { es: 'Por qué elegirnos', pt: 'Diferenciais', en: 'Why choose us' },
    title: { es: 'Beneficios de viajar con Fedetelleva', pt: 'Vantagens de viajar com a Fedetelleva', en: 'Key benefits on every trip' },
    lead: { es: 'Atención local, vehículos preparados y tarifa transparente.', pt: 'Atendimento local, carros preparados e tarifa clara.', en: 'Local dispatch, winter-ready fleet, and clear pricing.' },
  },
  ctaBanner: {
    eyebrow: { es: 'Reserva directa', pt: 'Reserva direta', en: 'Direct booking' },
    title: { es: '¿Querés coordinar un traslado especial?', pt: 'Quer combinar um transfer especial?', en: 'Need a tailored Bariloche transfer?' },
    lead: { es: 'Cotizá online en menos de un minuto o escribinos directo.', pt: 'Cote online em segundos ou fale conosco.', en: 'Quote online in seconds or reach us directly.' },
  },
  customBlock: {
    eyebrow: { es: 'Información útil', pt: 'Informação útil', en: 'Travel info' },
    title: { es: 'Nuevo bloque de contenido libre', pt: 'Novo bloco de conteúdo livre', en: 'New custom content section' },
    lead: { es: 'Información clave para aprovechar tu viaje en la Patagonia.', pt: 'Detalhes importantes para sua viagem na Patagônia.', en: 'Helpful local details for your stay in Patagonia.' },
  },
  splitMedia: {
    eyebrow: { es: 'Traslados de montaña', pt: 'Transfers de montanha', en: 'Mountain transfers' },
    title: { es: 'Viajá cómodo hacia los centros de esquí y lagos', pt: 'Viaje com conforto para esqui e lagos', en: 'Ride comfortably to ski resorts & lakes' },
    lead: { es: 'Unidades preparadas para nieve, equipaje deportivo y familias.', pt: 'Veículos preparados para neve, esquis e famílias.', en: 'Winter-ready vehicles built for ski gear and families.' },
  },
};

function mergeLayoutWithDefaults(current?: HomeBlockConfig[]): HomeBlockConfig[] {
  const source = current && current.length > 0 ? current : DEFAULT_HOME_LAYOUT;
  const byId = new Map<string, HomeBlockConfig>();

  for (const b of source) {
    const blockId = b.id || b.key;
    byId.set(blockId, {
      ...b,
      id: blockId,
      tintBg: b.tintBg ?? (b.key === 'features' || b.key === 'customBlock'),
      eyebrow: b.eyebrow ? { ...b.eyebrow } : { es: '', pt: '', en: '' },
      title: b.title ? { ...b.title } : { es: '', pt: '', en: '' },
      lead: b.lead ? { ...b.lead } : { es: '', pt: '', en: '' },
    });
  }

  // Ensure every core system block exists even if saved layout omitted one
  for (const def of DEFAULT_HOME_LAYOUT) {
    const defId = def.id || def.key;
    if (CORE_KEYS.has(def.key) && !byId.has(defId)) {
      byId.set(defId, {
        ...def,
        id: defId,
        tintBg: def.tintBg ?? false,
        eyebrow: def.eyebrow ? { ...def.eyebrow } : { es: '', pt: '', en: '' },
        title: def.title ? { ...def.title } : { es: '', pt: '', en: '' },
        lead: def.lead ? { ...def.lead } : { es: '', pt: '', en: '' },
      });
    }
  }

  // If using initial defaults or no dynamic blocks saved yet, include initial FAQ if missing
  if (!current || current.length === 0) {
    for (const def of DEFAULT_HOME_LAYOUT) {
      const defId = def.id || def.key;
      if (!byId.has(defId)) {
        byId.set(defId, {
          ...def,
          id: defId,
          tintBg: def.tintBg ?? (def.key === 'features' || def.key === 'customBlock'),
          eyebrow: def.eyebrow ? { ...def.eyebrow } : { es: '', pt: '', en: '' },
          title: def.title ? { ...def.title } : { es: '', pt: '', en: '' },
          lead: def.lead ? { ...def.lead } : { es: '', pt: '', en: '' },
        });
      }
    }
  }

  return Array.from(byId.values())
    .sort((a, b) => a.order - b.order)
    .map((b, idx) => ({ ...b, order: idx + 1 }));
}

function cloneSiteBlockDoc(src: SiteBlockDocument): SiteBlockDocument {
  return {
    ...src,
    faqItems: (src.faqItems || []).map((item) => ({
      ...item,
      question: { ...item.question },
      answer: { ...item.answer },
    })),
    featureItems: (src.featureItems || []).map((item) => ({
      ...item,
      title: { ...item.title },
      description: { ...item.description },
    })),
    ctaBanner: {
      eyebrow: { ...(src.ctaBanner?.eyebrow ?? DEFAULT_EXTRA_BLOCKS.ctaBanner.eyebrow) },
      title: { ...(src.ctaBanner?.title ?? DEFAULT_EXTRA_BLOCKS.ctaBanner.title) },
      body: { ...(src.ctaBanner?.body ?? DEFAULT_EXTRA_BLOCKS.ctaBanner.body) },
      buttonLabel: { ...(src.ctaBanner?.buttonLabel ?? DEFAULT_EXTRA_BLOCKS.ctaBanner.buttonLabel) },
      actionType: src.ctaBanner?.actionType ?? DEFAULT_EXTRA_BLOCKS.ctaBanner.actionType,
    },
    customBody: { ...(src.customBody ?? DEFAULT_EXTRA_BLOCKS.customBlock.body) },
    splitMedia: {
      imageUrl: src.splitMedia?.imageUrl ?? DEFAULT_SPLIT_MEDIA.imageUrl,
      imageMediaId: src.splitMedia?.imageMediaId ?? DEFAULT_SPLIT_MEDIA.imageMediaId,
      imageAlt: { ...(src.splitMedia?.imageAlt ?? DEFAULT_SPLIT_MEDIA.imageAlt) },
      imagePosition: src.splitMedia?.imagePosition ?? DEFAULT_SPLIT_MEDIA.imagePosition,
      body: { ...(src.splitMedia?.body ?? DEFAULT_SPLIT_MEDIA.body) },
      buttonLabel: { ...(src.splitMedia?.buttonLabel ?? DEFAULT_SPLIT_MEDIA.buttonLabel) },
    },
  };
}

function buildInitialBlockDocsMap(
  layoutBlocks: HomeBlockConfig[],
  siteBlocksMap: Record<string, SiteBlockDocument>,
  legacyExtra?: ExtraBlocksContent
): Record<string, SiteBlockDocument> {
  const result: Record<string, SiteBlockDocument> = {};

  for (const b of layoutBlocks) {
    if (!isDynamicBlockKey(b.key)) continue;
    const blockId = b.id || b.key;

    if (siteBlocksMap[blockId]) {
      result[blockId] = cloneSiteBlockDoc(siteBlocksMap[blockId]);
      continue;
    }

    const base = createDefaultSiteBlock(blockId, b.key, b.enabled);
    if (legacyExtra && blockId === b.key) {
      if (b.key === 'faq' && legacyExtra.faqItems) {
        base.faqItems = legacyExtra.faqItems.map((it) => ({
          ...it,
          question: { ...it.question },
          answer: { ...it.answer },
        }));
      }
      if (b.key === 'features' && legacyExtra.featureItems) {
        base.featureItems = legacyExtra.featureItems.map((it) => ({
          ...it,
          title: { ...it.title },
          description: { ...it.description },
        }));
      }
      if (b.key === 'ctaBanner' && legacyExtra.ctaBanner) {
        base.ctaBanner = {
          eyebrow: { ...legacyExtra.ctaBanner.eyebrow },
          title: { ...legacyExtra.ctaBanner.title },
          body: { ...legacyExtra.ctaBanner.body },
          buttonLabel: { ...legacyExtra.ctaBanner.buttonLabel },
          actionType: legacyExtra.ctaBanner.actionType,
        };
      }
      if (b.key === 'customBlock' && legacyExtra.customBlock?.body) {
        base.customBody = { ...legacyExtra.customBlock.body };
      }
    }
    base.tintBg = Boolean(b.tintBg ?? base.tintBg);
    result[blockId] = cloneSiteBlockDoc(base);
  }

  return result;
}

function toLoc(loc: LocalizedText | undefined, maxLen: number, fallbackToEs = false): LocalizedText {
  const es = (loc?.es || '').trim().slice(0, maxLen);
  const ptRaw = (loc?.pt || '').trim();
  const enRaw = (loc?.en || '').trim();
  return {
    es,
    pt: (ptRaw || (fallbackToEs ? es : '')).slice(0, maxLen),
    en: (enRaw || (fallbackToEs ? es : '')).slice(0, maxLen),
  };
}

function toRichLoc(loc?: LocalizedText): LocalizedText {
  return {
    es: sanitizeRichHtml(loc?.es || '').slice(0, 15000),
    pt: sanitizeRichHtml(loc?.pt || '').slice(0, 15000),
    en: sanitizeRichHtml(loc?.en || '').slice(0, 15000),
  };
}

export const AdminLayoutTab: React.FC = () => {
  const { siteContent, siteBlocksMap, navigate } = useApp();
  const [blocks, setBlocks] = useState<HomeBlockConfig[]>(() =>
    mergeLayoutWithDefaults(siteContent.layout)
  );
  const [blockDocsMap, setBlockDocsMap] = useState<Record<string, SiteBlockDocument>>(() =>
    buildInitialBlockDocsMap(
      mergeLayoutWithDefaults(siteContent.layout),
      siteBlocksMap,
      siteContent.extraBlocks
    )
  );
  const [deletedBlockIds, setDeletedBlockIds] = useState<string[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editLang, setEditLang] = useState<LangCode>('es');
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (dirtyRef.current) return;
    const merged = mergeLayoutWithDefaults(siteContent.layout);
    setBlocks(merged);
    setBlockDocsMap(buildInitialBlockDocsMap(merged, siteBlocksMap, siteContent.extraBlocks));
  }, [siteContent.layout, siteContent.extraBlocks, siteBlocksMap]);

  const markDirty = () => {
    dirtyRef.current = true;
    setSavedFlag(false);
  };

  const getBlockId = (b: HomeBlockConfig) => b.id || b.key;

  const getDocForBlock = (block: HomeBlockConfig): SiteBlockDocument => {
    const id = getBlockId(block);
    if (blockDocsMap[id]) return blockDocsMap[id];
    const type: DynamicBlockType = isDynamicBlockKey(block.key) ? block.key : 'customBlock';
    return createDefaultSiteBlock(id, type, block.enabled);
  };

  const updateBlockDoc = (
    blockId: string,
    blockType: DynamicBlockType,
    enabled: boolean,
    updater: (prev: SiteBlockDocument) => SiteBlockDocument
  ) => {
    markDirty();
    setBlockDocsMap((prev) => {
      const current = prev[blockId] ?? createDefaultSiteBlock(blockId, blockType, enabled);
      return {
        ...prev,
        [blockId]: updater(current),
      };
    });
  };

  const handleAddNewBlock = (blockType: DynamicBlockType) => {
    if (blocks.length >= 30) return;
    markDirty();
    const newId = `${blockType}_${Date.now().toString(36).slice(-6)}`;
    const copy = NEW_BLOCK_TEMPLATE_COPY[blockType];
    const newBlockDoc = createDefaultSiteBlock(newId, blockType, true);
    const newLayoutItem: HomeBlockConfig = {
      id: newId,
      key: blockType,
      enabled: true,
      order: blocks.length + 1,
      tintBg: newBlockDoc.tintBg,
      eyebrow: { ...copy.eyebrow },
      title: { ...copy.title },
      lead: { ...copy.lead },
    };

    // Insert right before reviews if reviews is at the end, otherwise append
    setBlocks((prev) => {
      const reviewsIdx = prev.findIndex((b) => b.key === 'reviews');
      const next = [...prev];
      if (reviewsIdx >= 0) {
        next.splice(reviewsIdx, 0, newLayoutItem);
      } else {
        next.push(newLayoutItem);
      }
      return next.map((b, idx) => ({ ...b, order: idx + 1 }));
    });
    setBlockDocsMap((prev) => ({
      ...prev,
      [newId]: cloneSiteBlockDoc(newBlockDoc),
    }));
    setExpandedId(newId);
  };

  const handleDuplicateBlock = (block: HomeBlockConfig, index: number) => {
    if (blocks.length >= 30 || !isDynamicBlockKey(block.key)) return;
    markDirty();
    const srcId = getBlockId(block);
    const newId = `${block.key}_${Date.now().toString(36).slice(-6)}`;
    const srcDoc = getDocForBlock(block);
    const clonedDoc = cloneSiteBlockDoc({ ...srcDoc, id: newId });

    const clonedLayoutItem: HomeBlockConfig = {
      id: newId,
      key: block.key,
      enabled: block.enabled,
      order: index + 2,
      tintBg: Boolean(block.tintBg),
      eyebrow: block.eyebrow ? { ...block.eyebrow } : { es: '', pt: '', en: '' },
      title: block.title
        ? {
            es: block.title.es ? `${block.title.es} (copia)` : '',
            pt: block.title.pt ? `${block.title.pt} (cópia)` : '',
            en: block.title.en ? `${block.title.en} (copy)` : '',
          }
        : { es: '', pt: '', en: '' },
      lead: block.lead ? { ...block.lead } : { es: '', pt: '', en: '' },
    };

    setBlocks((prev) => {
      const copy = [...prev];
      copy.splice(index + 1, 0, clonedLayoutItem);
      return copy.map((b, idx) => ({ ...b, order: idx + 1 }));
    });
    setBlockDocsMap((prev) => ({
      ...prev,
      [newId]: clonedDoc,
    }));
    setExpandedId(newId);
  };

  const handleDeleteBlock = (block: HomeBlockConfig) => {
    if (CORE_KEYS.has(block.key)) return;
    const id = getBlockId(block);
    markDirty();
    setBlocks((prev) =>
      prev.filter((b) => getBlockId(b) !== id).map((b, idx) => ({ ...b, order: idx + 1 }))
    );
    if (siteBlocksMap[id]) {
      setDeletedBlockIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }
    if (expandedId === id) setExpandedId(null);
  };

  const toggleBlock = (blockId: string) => {
    markDirty();
    setBlocks((prev) =>
      prev.map((b) => (getBlockId(b) === blockId ? { ...b, enabled: !b.enabled } : b))
    );
  };

  const toggleBlockTint = (blockId: string, nextTint: boolean) => {
    markDirty();
    setBlocks((prev) =>
      prev.map((b) => (getBlockId(b) === blockId ? { ...b, tintBg: nextTint } : b))
    );
    setBlockDocsMap((prev) => {
      const existing = prev[blockId];
      if (!existing) return prev;
      return {
        ...prev,
        [blockId]: { ...existing, tintBg: nextTint },
      };
    });
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    markDirty();
    setBlocks((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy.map((b, idx) => ({ ...b, order: idx + 1 }));
    });
  };

  const updateBlockText = (
    blockId: string,
    field: 'eyebrow' | 'title' | 'lead',
    value: string
  ) => {
    markDirty();
    setBlocks((prev) =>
      prev.map((b) => {
        if (getBlockId(b) !== blockId) return b;
        const currentLoc: LocalizedText = b[field] || { es: '', pt: '', en: '' };
        return {
          ...b,
          [field]: {
            ...currentLoc,
            [editLang]: value,
          },
        };
      })
    );
  };

  const handleRestoreDefaults = () => {
    markDirty();
    const defaults = mergeLayoutWithDefaults(DEFAULT_HOME_LAYOUT);
    setBlocks(defaults);
    setBlockDocsMap(buildInitialBlockDocsMap(defaults, siteBlocksMap, siteContent.extraBlocks));
  };

  // FAQ sub-item helpers per blockId
  const handleAddFaq = (block: HomeBlockConfig) => {
    const id = getBlockId(block);
    const docData = getDocForBlock(block);
    if (docData.faqItems.length >= 20) return;
    const itemId = `faq_${Date.now().toString(36).slice(-6)}`;
    const newItem: FaqItem = {
      id: itemId,
      question: {
        es: 'Nueva pregunta frecuente',
        pt: 'Nova pergunta frequente',
        en: 'New FAQ question',
      },
      answer: {
        es: 'Escribí acá la respuesta detallada para tus pasajeros.',
        pt: 'Escreva aqui a resposta.',
        en: 'Write the detailed answer here.',
      },
      active: true,
    };
    updateBlockDoc(id, 'faq', block.enabled, (prev) => ({
      ...prev,
      faqItems: [...prev.faqItems, newItem],
    }));
  };

  const moveFaq = (block: HomeBlockConfig, idx: number, delta: -1 | 1) => {
    const id = getBlockId(block);
    updateBlockDoc(id, 'faq', block.enabled, (prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.faqItems.length) return prev;
      const copy = [...prev.faqItems];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return { ...prev, faqItems: copy };
    });
  };

  // Feature sub-item helpers per blockId
  const handleAddFeature = (block: HomeBlockConfig) => {
    const id = getBlockId(block);
    const docData = getDocForBlock(block);
    if (docData.featureItems.length >= 8) return;
    const itemId = `feat_${Date.now().toString(36).slice(-6)}`;
    const newItem: FeatureItem = {
      id: itemId,
      icon: 'shield',
      title: { es: 'Nuevo diferencial', pt: 'Novo diferencial', en: 'New highlight' },
      description: {
        es: 'Descripción breve del beneficio.',
        pt: 'Descrição breve do benefício.',
        en: 'Short benefit description.',
      },
      active: true,
    };
    updateBlockDoc(id, 'features', block.enabled, (prev) => ({
      ...prev,
      featureItems: [...prev.featureItems, newItem],
    }));
  };

  const moveFeature = (block: HomeBlockConfig, idx: number, delta: -1 | 1) => {
    const id = getBlockId(block);
    updateBlockDoc(id, 'features', block.enabled, (prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.featureItems.length) return prev;
      const copy = [...prev.featureItems];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return { ...prev, featureItems: copy };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSavedFlag(false);
    try {
      const cleanLayout: HomeBlockConfig[] = blocks.slice(0, 30).map((b, idx) => ({
        id: getBlockId(b),
        key: b.key,
        enabled: Boolean(b.enabled),
        order: idx + 1,
        tintBg: Boolean(b.tintBg),
        eyebrow: toLoc(b.eyebrow, 100),
        title: toLoc(b.title, 140),
        lead: toLoc(b.lead, 300),
      }));

      const validFeatureIcons = new Set<FeatureIconKey>([
        'map',
        'shield',
        'clock',
        'snowflake',
        'plane',
        'credit-card',
      ]);

      // 1. Write each dynamic block document to /siteBlocks/{blockId}
      const dynamicBlocks = cleanLayout.filter((b) => isDynamicBlockKey(b.key));
      await Promise.all(
        dynamicBlocks.map((b) => {
          const rawBlockId = getBlockId(b);
          const blockId = /^[a-zA-Z0-9_-]{1,128}$/.test(rawBlockId) ? rawBlockId : b.key;
          const blockType = b.key as DynamicBlockType;
          const rawDoc = blockDocsMap[blockId] ?? createDefaultSiteBlock(blockId, blockType, b.enabled);

          const cleanFaqItems = (rawDoc.faqItems || [])
            .filter((it) => (it.question?.es || '').trim().length > 0)
            .slice(0, 20)
            .map((it, idx) => ({
              id: /^[a-zA-Z0-9_-]{1,64}$/.test(it.id) ? it.id : `faq_${idx + 1}`,
              question: toLoc(it.question, 200, true),
              answer: toLoc(it.answer, 1200, true),
              active: Boolean(it.active),
            }));

          const cleanFeatureItems = (rawDoc.featureItems || [])
            .filter((it) => (it.title?.es || '').trim().length > 0)
            .slice(0, 8)
            .map((it, idx) => ({
              id: /^[a-zA-Z0-9_-]{1,64}$/.test(it.id) ? it.id : `feat_${idx + 1}`,
              icon: validFeatureIcons.has(it.icon) ? it.icon : 'shield',
              title: toLoc(it.title, 100, true),
              description: toLoc(it.description, 320, true),
              active: Boolean(it.active),
            }));

          const actionType: 'quoter' | 'routes' | 'whatsapp' =
            rawDoc.ctaBanner?.actionType === 'routes' || rawDoc.ctaBanner?.actionType === 'whatsapp'
              ? rawDoc.ctaBanner.actionType
              : 'quoter';

          const cleanBanner = {
            eyebrow: toLoc(rawDoc.ctaBanner?.eyebrow, 80),
            title: toLoc(rawDoc.ctaBanner?.title, 160),
            body: toLoc(rawDoc.ctaBanner?.body, 500),
            buttonLabel: toLoc(rawDoc.ctaBanner?.buttonLabel, 60),
            actionType,
          };

          const cleanSplitMedia = {
            imageUrl: (rawDoc.splitMedia?.imageUrl || '').trim().slice(0, 500),
            imageMediaId: (rawDoc.splitMedia?.imageMediaId || '').trim().slice(0, 128),
            imageAlt: toLoc(rawDoc.splitMedia?.imageAlt, 180),
            imagePosition: (rawDoc.splitMedia?.imagePosition === 'left' ? 'left' : 'right') as 'left' | 'right',
            body: toRichLoc(rawDoc.splitMedia?.body),
            buttonLabel: toLoc(rawDoc.splitMedia?.buttonLabel, 60),
          };

          const blockPayload = {
            blockType,
            enabled: Boolean(b.enabled),
            tintBg: Boolean(b.tintBg),
            faqItems: cleanFaqItems,
            featureItems: cleanFeatureItems,
            ctaBanner: cleanBanner,
            customBody: toRichLoc(rawDoc.customBody),
            splitMedia: cleanSplitMedia,
            updatedAt: serverTimestamp(),
          };

          return setDoc(doc(db, 'siteBlocks', blockId), blockPayload).catch((err) => {
            handleFirestoreError(err, OperationType.WRITE, `siteBlocks/${blockId}`);
            throw err;
          });
        })
      );

      // 2. Delete removed custom blocks from /siteBlocks
      const activeIds = new Set(dynamicBlocks.map((b) => getBlockId(b)));
      const toDelete = deletedBlockIds.filter((id) => !activeIds.has(id) && Boolean(siteBlocksMap[id]));
      if (toDelete.length > 0) {
        await Promise.all(
          toDelete.map((id) =>
            deleteDoc(doc(db, 'siteBlocks', id)).catch((err) => {
              handleFirestoreError(err, OperationType.DELETE, `siteBlocks/${id}`);
              throw err;
            })
          )
        );
      }

      // 3. Save ordered layout in siteContent/main
      const payload = buildSiteContentPayload(siteContent, {
        layout: cleanLayout,
      });

      await setDoc(doc(db, 'siteContent', 'main'), payload);
      dirtyRef.current = false;
      setDeletedBlockIds([]);
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 3000);
    } catch (error) {
      setErrorMsg('No se pudo guardar la estructura del sitio. Verificá tu conexión.');
      if (error instanceof Error && error.message.startsWith('{"error":')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.WRITE, 'siteContent/main');
    } finally {
      setSaving(false);
    }
  };

  const activeCount = blocks.filter((b) => b.enabled).length;

  return (
    <form onSubmit={handleSave} className="ftl-bo-view">
      <div className="ftl-bo-view__header">
        <div>
          <h2 className="ftl-bo-view__title">
            Estructura del sitio
            <HelpTip text="Creá nuevos bloques cuando necesites (FAQ, Tarjetas, Banner CTA, Bloque Libre HTML o Imagen + Texto), reordenalos, personalizá su contenido y publicalos en la portada." />
          </h2>
          <p className="ftl-bo-view__subtitle">
            {activeCount} de {blocks.length} bloques visibles actualmente en el sitio público.
          </p>
        </div>

        <div className="ftl-bo-view__actions">
          <button
            type="button"
            className="ftl-button ftl-button--ghost ftl-button--sm"
            onClick={handleRestoreDefaults}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Restaurar orden base</span>
          </button>
          <button
            type="submit"
            className="ftl-button ftl-button--primary ftl-button--sm"
            disabled={saving}
          >
            {saving ? 'Guardando...' : 'Publicar estructura'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <p className="ftl-form-error" role="alert">
          {errorMsg}
        </p>
      )}
      {savedFlag && (
        <p className="ftl-inline-status ftl-inline-status--success" role="status">
          <Check size={15} aria-hidden="true" /> Estructura y bloques personalizados publicados en vivo.
        </p>
      )}

      <div className="ftl-bo-surface">
        <div className="ftl-bo-surface__toolbar">
          <span className="ftl-field__label">Idioma de edición de textos y bloques</span>
          <div className="ftl-segmented">
            {(['es', 'pt', 'en'] as LangCode[]).map((code) => (
              <button
                key={code}
                type="button"
                className={`ftl-segmented__btn${editLang === code ? ' ftl-segmented__btn--active' : ''}`}
                onClick={() => setEditLang(code)}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Add New Dynamic Block Bar */}
        <div className="ftl-add-block-bar">
          <span className="ftl-add-block-bar__label">
            + Agregar nuevo bloque a la portada ({blocks.length}/30):
          </span>
          <div className="ftl-add-block-bar__actions">
            <button
              type="button"
              className="ftl-button ftl-button--secondary ftl-button--sm"
              disabled={blocks.length >= 30}
              onClick={() => handleAddNewBlock('faq')}
            >
              <Plus size={14} aria-hidden="true" />
              <span>FAQ Acordeón</span>
            </button>
            <button
              type="button"
              className="ftl-button ftl-button--secondary ftl-button--sm"
              disabled={blocks.length >= 30}
              onClick={() => handleAddNewBlock('features')}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Tarjetas / Ventajas</span>
            </button>
            <button
              type="button"
              className="ftl-button ftl-button--secondary ftl-button--sm"
              disabled={blocks.length >= 30}
              onClick={() => handleAddNewBlock('ctaBanner')}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Banner CTA</span>
            </button>
            <button
              type="button"
              className="ftl-button ftl-button--secondary ftl-button--sm"
              disabled={blocks.length >= 30}
              onClick={() => handleAddNewBlock('customBlock')}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Bloque Libre HTML</span>
            </button>
            <button
              type="button"
              className="ftl-button ftl-button--secondary ftl-button--sm"
              disabled={blocks.length >= 30}
              onClick={() => handleAddNewBlock('splitMedia')}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Imagen + Texto</span>
            </button>
          </div>
        </div>

        <div className="ftl-layout-list">
          {blocks.map((block, index) => {
            const meta = BLOCK_META[block.key];
            if (!meta) return null;
            const blockId = getBlockId(block);
            const isExpanded = expandedId === blockId;
            const isDynamic = isDynamicBlockKey(block.key);
            const isCore = CORE_KEYS.has(block.key);
            const customDisplayTitle = block.title?.[editLang] || block.title?.es;
            const rowTitle = isDynamic && customDisplayTitle ? customDisplayTitle : meta.name;
            const docData = isDynamic ? getDocForBlock(block) : null;

            return (
              <div
                key={blockId}
                className={`ftl-layout-row${!block.enabled ? ' ftl-layout-row--disabled' : ''}`}
              >
                <div className="ftl-layout-row__main">
                  <div className="ftl-layout-row__order ftl-mono">
                    {String(index + 1).padStart(2, '0')}
                  </div>

                  <div className="ftl-layout-row__info">
                    <div className="ftl-layout-row__title-line">
                      <strong>{rowTitle}</strong>
                      <span className="ftl-tag-chip">{meta.badge}</span>
                      <span className="ftl-mono ftl-layout-row__anchor">
                        #{blockId === 'faq' ? 'preguntas' : blockId}
                      </span>
                    </div>
                    <p className="ftl-layout-row__desc">{meta.summary}</p>
                  </div>

                  <div className="ftl-layout-row__controls">
                    <button
                      type="button"
                      className={`ftl-button ftl-button--sm ${
                        block.enabled ? 'ftl-button--secondary' : 'ftl-button--ghost'
                      }`}
                      onClick={() => toggleBlock(blockId)}
                    >
                      {block.enabled ? (
                        <>
                          <Eye size={14} aria-hidden="true" />
                          <span>Visible</span>
                        </>
                      ) : (
                        <>
                          <EyeOff size={14} aria-hidden="true" />
                          <span>Oculto</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className="ftl-icon-btn"
                      onClick={() => moveBlock(index, -1)}
                      disabled={index === 0}
                      aria-label="Subir bloque"
                      title="Subir bloque"
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      className="ftl-icon-btn"
                      onClick={() => moveBlock(index, 1)}
                      disabled={index === blocks.length - 1}
                      aria-label="Bajar bloque"
                      title="Bajar bloque"
                    >
                      <ArrowDown size={15} />
                    </button>

                    {isDynamic && (
                      <button
                        type="button"
                        className="ftl-icon-btn"
                        disabled={blocks.length >= 30}
                        onClick={() => handleDuplicateBlock(block, index)}
                        aria-label="Duplicar bloque"
                        title="Duplicar bloque"
                      >
                        <Copy size={14} />
                      </button>
                    )}

                    {!isCore && (
                      <button
                        type="button"
                        className="ftl-icon-btn ftl-icon-btn--danger"
                        onClick={() => handleDeleteBlock(block)}
                        aria-label="Eliminar bloque"
                        title="Eliminar bloque"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}

                    {meta.supportsHeadings ? (
                      <button
                        type="button"
                        className="ftl-button ftl-button--ghost ftl-button--sm"
                        onClick={() => setExpandedId(isExpanded ? null : blockId)}
                      >
                        <span>{meta.hasContentEditor ? 'Editar bloque' : 'Textos'}</span>
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="ftl-button ftl-button--ghost ftl-button--sm"
                        onClick={() => navigate('/admin/brand')}
                      >
                        Editar Hero
                      </button>
                    )}
                  </div>
                </div>

                {meta.supportsHeadings && isExpanded && (
                  <div className="ftl-layout-row__editor">
                    <div className="ftl-form-row">
                      <div className="ftl-field">
                        <label className="ftl-field__label">
                          Antetítulo / Eyebrow ({editLang.toUpperCase()})
                          <HelpTip text="Dejalo vacío para usar el texto predeterminado del idioma." />
                        </label>
                        <input
                          type="text"
                          className="ftl-input"
                          value={block.eyebrow?.[editLang] || ''}
                          onChange={(e) => updateBlockText(blockId, 'eyebrow', e.target.value)}
                          placeholder="Ej. Nuestros servicios"
                          maxLength={100}
                        />
                      </div>
                      <div className="ftl-field">
                        <label className="ftl-field__label">
                          Título de la sección ({editLang.toUpperCase()})
                        </label>
                        <input
                          type="text"
                          className="ftl-input"
                          value={block.title?.[editLang] || ''}
                          onChange={(e) => updateBlockText(blockId, 'title', e.target.value)}
                          placeholder="Título principal del bloque"
                          maxLength={140}
                        />
                      </div>
                    </div>

                    <div className="ftl-field">
                      <label className="ftl-field__label">
                        Bajada / Descripción ({editLang.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        className="ftl-input"
                        value={block.lead?.[editLang] || ''}
                        onChange={(e) => updateBlockText(blockId, 'lead', e.target.value)}
                        placeholder="Descripción breve que aparece debajo del título"
                        maxLength={300}
                      />
                    </div>

                    {isDynamic && (
                      <label className="ftl-checkbox">
                        <input
                          type="checkbox"
                          checked={Boolean(block.tintBg)}
                          onChange={(e) => toggleBlockTint(blockId, e.target.checked)}
                        />
                        <span>Usar fondo suave alternado para separar visualmente de los bloques vecinos</span>
                      </label>
                    )}

                    {/* Per-block content editors backed by /siteBlocks/{blockId} */}
                    {block.key === 'faq' && docData && (
                      <div className="ftl-block-subeditor">
                        <div className="ftl-block-subeditor__head">
                          <strong>Preguntas y respuestas ({docData.faqItems.length}/20)</strong>
                          <button
                            type="button"
                            className="ftl-button ftl-button--secondary ftl-button--sm"
                            onClick={() => handleAddFaq(block)}
                            disabled={docData.faqItems.length >= 20}
                          >
                            <Plus size={14} aria-hidden="true" />
                            <span>Agregar pregunta</span>
                          </button>
                        </div>

                        <div className="ftl-block-subeditor__list">
                          {docData.faqItems.map((item, qIdx) => (
                            <div key={item.id} className="ftl-subitem-card">
                              <div className="ftl-subitem-card__top">
                                <span className="ftl-mono">#{qIdx + 1}</span>
                                <label className="ftl-checkbox">
                                  <input
                                    type="checkbox"
                                    checked={item.active}
                                    onChange={(e) => {
                                      const checked = e.target.checked;
                                      updateBlockDoc(blockId, 'faq', block.enabled, (prev) => ({
                                        ...prev,
                                        faqItems: prev.faqItems.map((it, i) =>
                                          i === qIdx ? { ...it, active: checked } : it
                                        ),
                                      }));
                                    }}
                                  />
                                  <span>Visible</span>
                                </label>
                                <div className="ftl-subitem-card__actions">
                                  <button
                                    type="button"
                                    className="ftl-icon-btn"
                                    disabled={qIdx === 0}
                                    onClick={() => moveFaq(block, qIdx, -1)}
                                    aria-label="Subir pregunta"
                                  >
                                    <ArrowUp size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="ftl-icon-btn"
                                    disabled={qIdx === docData.faqItems.length - 1}
                                    onClick={() => moveFaq(block, qIdx, 1)}
                                    aria-label="Bajar pregunta"
                                  >
                                    <ArrowDown size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="ftl-icon-btn ftl-icon-btn--danger"
                                    onClick={() =>
                                      updateBlockDoc(blockId, 'faq', block.enabled, (prev) => ({
                                        ...prev,
                                        faqItems: prev.faqItems.filter((_, i) => i !== qIdx),
                                      }))
                                    }
                                    aria-label="Eliminar pregunta"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>

                              <div className="ftl-field">
                                <label className="ftl-field__label">
                                  Pregunta ({editLang.toUpperCase()})
                                </label>
                                <input
                                  type="text"
                                  className="ftl-input ftl-input--sm"
                                  value={item.question[editLang]}
                                  maxLength={200}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateBlockDoc(blockId, 'faq', block.enabled, (prev) => ({
                                      ...prev,
                                      faqItems: prev.faqItems.map((it, i) =>
                                        i === qIdx
                                          ? { ...it, question: { ...it.question, [editLang]: val } }
                                          : it
                                      ),
                                    }));
                                  }}
                                />
                              </div>

                              <div className="ftl-field">
                                <label className="ftl-field__label">
                                  Respuesta ({editLang.toUpperCase()})
                                </label>
                                <textarea
                                  rows={2}
                                  className="ftl-input"
                                  value={item.answer[editLang]}
                                  maxLength={1200}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateBlockDoc(blockId, 'faq', block.enabled, (prev) => ({
                                      ...prev,
                                      faqItems: prev.faqItems.map((it, i) =>
                                        i === qIdx
                                          ? { ...it, answer: { ...it.answer, [editLang]: val } }
                                          : it
                                      ),
                                    }));
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {block.key === 'features' && docData && (
                      <div className="ftl-block-subeditor">
                        <div className="ftl-block-subeditor__head">
                          <strong>Tarjetas de ventajas ({docData.featureItems.length}/8)</strong>
                          <button
                            type="button"
                            className="ftl-button ftl-button--secondary ftl-button--sm"
                            onClick={() => handleAddFeature(block)}
                            disabled={docData.featureItems.length >= 8}
                          >
                            <Plus size={14} aria-hidden="true" />
                            <span>Agregar tarjeta</span>
                          </button>
                        </div>

                        <div className="ftl-block-subeditor__list">
                          {docData.featureItems.map((item, fIdx) => (
                            <div key={item.id} className="ftl-subitem-card">
                              <div className="ftl-subitem-card__top">
                                <span className="ftl-mono">#{fIdx + 1}</span>
                                <label className="ftl-checkbox">
                                  <input
                                    type="checkbox"
                                    checked={item.active}
                                    onChange={(e) => {
                                      const checked = e.target.checked;
                                      updateBlockDoc(blockId, 'features', block.enabled, (prev) => ({
                                        ...prev,
                                        featureItems: prev.featureItems.map((it, i) =>
                                          i === fIdx ? { ...it, active: checked } : it
                                        ),
                                      }));
                                    }}
                                  />
                                  <span>Visible</span>
                                </label>
                                <div className="ftl-subitem-card__actions">
                                  <button
                                    type="button"
                                    className="ftl-icon-btn"
                                    disabled={fIdx === 0}
                                    onClick={() => moveFeature(block, fIdx, -1)}
                                    aria-label="Subir tarjeta"
                                  >
                                    <ArrowUp size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="ftl-icon-btn"
                                    disabled={fIdx === docData.featureItems.length - 1}
                                    onClick={() => moveFeature(block, fIdx, 1)}
                                    aria-label="Bajar tarjeta"
                                  >
                                    <ArrowDown size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="ftl-icon-btn ftl-icon-btn--danger"
                                    onClick={() =>
                                      updateBlockDoc(blockId, 'features', block.enabled, (prev) => ({
                                        ...prev,
                                        featureItems: prev.featureItems.filter((_, i) => i !== fIdx),
                                      }))
                                    }
                                    aria-label="Eliminar tarjeta"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>

                              <div className="ftl-form-row">
                                <div className="ftl-field">
                                  <label className="ftl-field__label">Ícono</label>
                                  <select
                                    className="ftl-input ftl-input--sm"
                                    value={item.icon}
                                    onChange={(e) => {
                                      const val = e.target.value as FeatureIconKey;
                                      updateBlockDoc(blockId, 'features', block.enabled, (prev) => ({
                                        ...prev,
                                        featureItems: prev.featureItems.map((it, i) =>
                                          i === fIdx ? { ...it, icon: val } : it
                                        ),
                                      }));
                                    }}
                                  >
                                    <option value="map">Mapa / Ruta</option>
                                    <option value="snowflake">Montaña / Nieve</option>
                                    <option value="plane">Aeropuerto / Vuelo</option>
                                    <option value="shield">Seguridad / Habilitación</option>
                                    <option value="clock">Puntualidad / 24 hs</option>
                                    <option value="credit-card">Medios de pago</option>
                                  </select>
                                </div>
                                <div className="ftl-field">
                                  <label className="ftl-field__label">
                                    Título ({editLang.toUpperCase()})
                                  </label>
                                  <input
                                    type="text"
                                    className="ftl-input ftl-input--sm"
                                    value={item.title[editLang]}
                                    maxLength={100}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      updateBlockDoc(blockId, 'features', block.enabled, (prev) => ({
                                        ...prev,
                                        featureItems: prev.featureItems.map((it, i) =>
                                          i === fIdx
                                            ? { ...it, title: { ...it.title, [editLang]: val } }
                                            : it
                                        ),
                                      }));
                                    }}
                                  />
                                </div>
                              </div>

                              <div className="ftl-field">
                                <label className="ftl-field__label">
                                  Descripción ({editLang.toUpperCase()})
                                </label>
                                <textarea
                                  rows={2}
                                  className="ftl-input"
                                  value={item.description[editLang]}
                                  maxLength={320}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateBlockDoc(blockId, 'features', block.enabled, (prev) => ({
                                      ...prev,
                                      featureItems: prev.featureItems.map((it, i) =>
                                        i === fIdx
                                          ? {
                                              ...it,
                                              description: { ...it.description, [editLang]: val },
                                            }
                                          : it
                                      ),
                                    }));
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {block.key === 'ctaBanner' && docData && (
                      <div className="ftl-block-subeditor">
                        <div className="ftl-block-subeditor__head">
                          <strong>Contenido y botón del Banner CTA</strong>
                        </div>
                        <div className="ftl-form-row">
                          <div className="ftl-field">
                            <label className="ftl-field__label">
                              Texto del botón ({editLang.toUpperCase()})
                            </label>
                            <input
                              type="text"
                              className="ftl-input ftl-input--sm"
                              value={docData.ctaBanner.buttonLabel[editLang]}
                              maxLength={60}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateBlockDoc(blockId, 'ctaBanner', block.enabled, (prev) => ({
                                  ...prev,
                                  ctaBanner: {
                                    ...prev.ctaBanner,
                                    buttonLabel: { ...prev.ctaBanner.buttonLabel, [editLang]: val },
                                  },
                                }));
                              }}
                            />
                          </div>
                          <div className="ftl-field">
                            <label className="ftl-field__label">Acción al hacer clic</label>
                            <select
                              className="ftl-input ftl-input--sm"
                              value={docData.ctaBanner.actionType}
                              onChange={(e) => {
                                const val = e.target.value as 'quoter' | 'routes' | 'whatsapp';
                                updateBlockDoc(blockId, 'ctaBanner', block.enabled, (prev) => ({
                                  ...prev,
                                  ctaBanner: { ...prev.ctaBanner, actionType: val },
                                }));
                              }}
                            >
                              <option value="quoter">Ir al cotizador (#cotizador)</option>
                              <option value="routes">Ver rutas destacadas (#rutas)</option>
                              <option value="whatsapp">Abrir WhatsApp configurado</option>
                            </select>
                          </div>
                        </div>
                        <div className="ftl-field">
                          <label className="ftl-field__label">
                            Cuerpo del aviso ({editLang.toUpperCase()})
                          </label>
                          <textarea
                            rows={2}
                            className="ftl-input"
                            value={docData.ctaBanner.body[editLang]}
                            maxLength={500}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateBlockDoc(blockId, 'ctaBanner', block.enabled, (prev) => ({
                                ...prev,
                                ctaBanner: {
                                  ...prev.ctaBanner,
                                  body: { ...prev.ctaBanner.body, [editLang]: val },
                                },
                              }));
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {block.key === 'customBlock' && docData && (
                      <div className="ftl-block-subeditor">
                        <div className="ftl-block-subeditor__head">
                          <strong>Contenido HTML enriquecido ({editLang.toUpperCase()})</strong>
                        </div>
                        <RichTextEditor
                          value={docData.customBody[editLang]}
                          onChange={(html) =>
                            updateBlockDoc(blockId, 'customBlock', block.enabled, (prev) => ({
                              ...prev,
                              customBody: { ...prev.customBody, [editLang]: html },
                            }))
                          }
                          placeholder="Escribí acá contenido libre con títulos, negritas, listas o enlaces..."
                        />
                      </div>
                    )}

                    {block.key === 'splitMedia' && docData && (
                      <div className="ftl-block-subeditor">
                        <div className="ftl-block-subeditor__head">
                          <strong>Imagen + Texto ({editLang.toUpperCase()})</strong>
                        </div>

                        <MediaPickerField
                          label="Fotografía del bloque"
                          helpText="Elegí una foto de la Mediateca WebP o pegá una URL."
                          mediaId={docData.splitMedia.imageMediaId}
                          imageUrl={docData.splitMedia.imageUrl}
                          defaultAspect="4:3"
                          onChange={({ mediaId, imageUrl }) =>
                            updateBlockDoc(blockId, 'splitMedia', block.enabled, (prev) => ({
                              ...prev,
                              splitMedia: {
                                ...prev.splitMedia,
                                imageMediaId: mediaId,
                                imageUrl,
                              },
                            }))
                          }
                        />

                        <div className="ftl-form-row">
                          <div className="ftl-field">
                            <label className="ftl-field__label">Ubicación de la imagen</label>
                            <select
                              className="ftl-input ftl-input--sm"
                              value={docData.splitMedia.imagePosition}
                              onChange={(e) => {
                                const val = e.target.value === 'left' ? 'left' : 'right';
                                updateBlockDoc(blockId, 'splitMedia', block.enabled, (prev) => ({
                                  ...prev,
                                  splitMedia: { ...prev.splitMedia, imagePosition: val },
                                }));
                              }}
                            >
                              <option value="right">Imagen a la derecha / Texto a la izquierda</option>
                              <option value="left">Imagen a la izquierda / Texto a la derecha</option>
                            </select>
                          </div>
                          <div className="ftl-field">
                            <label className="ftl-field__label">
                              Texto alternativo (ALT · {editLang.toUpperCase()})
                            </label>
                            <input
                              type="text"
                              className="ftl-input ftl-input--sm"
                              value={docData.splitMedia.imageAlt[editLang]}
                              maxLength={180}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateBlockDoc(blockId, 'splitMedia', block.enabled, (prev) => ({
                                  ...prev,
                                  splitMedia: {
                                    ...prev.splitMedia,
                                    imageAlt: { ...prev.splitMedia.imageAlt, [editLang]: val },
                                  },
                                }));
                              }}
                            />
                          </div>
                        </div>

                        <div className="ftl-field">
                          <label className="ftl-field__label">
                            Botón al cotizador (opcional · {editLang.toUpperCase()})
                          </label>
                          <input
                            type="text"
                            className="ftl-input ftl-input--sm"
                            value={docData.splitMedia.buttonLabel[editLang]}
                            maxLength={60}
                            placeholder="Ej. Cotizar este traslado (dejalo vacío si no querés botón)"
                            onChange={(e) => {
                              const val = e.target.value;
                              updateBlockDoc(blockId, 'splitMedia', block.enabled, (prev) => ({
                                ...prev,
                                splitMedia: {
                                  ...prev.splitMedia,
                                  buttonLabel: {
                                    ...prev.splitMedia.buttonLabel,
                                    [editLang]: val,
                                  },
                                },
                              }));
                            }}
                          />
                        </div>

                        <div className="ftl-field">
                          <label className="ftl-field__label">
                            Cuerpo del bloque ({editLang.toUpperCase()})
                          </label>
                          <RichTextEditor
                            value={docData.splitMedia.body[editLang]}
                            onChange={(html) =>
                              updateBlockDoc(blockId, 'splitMedia', block.enabled, (prev) => ({
                                ...prev,
                                splitMedia: {
                                  ...prev.splitMedia,
                                  body: { ...prev.splitMedia.body, [editLang]: html },
                                },
                              }))
                            }
                            placeholder="Escribí acá el contenido que acompaña la imagen..."
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </form>
  );
};
