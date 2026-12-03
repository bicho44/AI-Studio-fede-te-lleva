import type {
  BookingPoint,
  CmsPage,
  CmsSection,
  DynamicBlockType,
  ExtraBlocksContent,
  FaqItem,
  FeaturedRoute,
  FeatureItem,
  HomeBlockConfig,
  NightTariffConfig,
  Review,
  RouteWaypoint,
  ServiceTier,
  SiteBlockDocument,
  SiteContent,
  SplitMediaConfig,
  TripExtraConfig,
} from '../types';

export const BARILOCHE_IMAGES = {
  hero: '/src/assets/images/hero_ruta40_real_ka_1795198464640.jpg',
  urban: '/src/assets/images/centro_civico_real_ka_1795198290486.jpg',
  airport: '/src/assets/images/airport_brc_real_ka_1795198288533.jpg',
  catedral: '/src/assets/images/catedral_base_real_ka_1795198466124.jpg',
  circuitoChico: '/src/assets/images/circuito_chico_real_ka_1795198465313.jpg',
} as const;

export const LEGACY_IMAGE_UPGRADE_MAP: Record<string, string> = {
  '/src/assets/images/hero_bariloche_bustillo_1795186772420.jpg': BARILOCHE_IMAGES.hero,
  '/src/assets/images/service_bariloche_urban_1795186771022.jpg': BARILOCHE_IMAGES.urban,
  '/src/assets/images/service_airport_brc_1795186772575.jpg': BARILOCHE_IMAGES.airport,
  '/src/assets/images/service_cerro_catedral_1795186771400.jpg': BARILOCHE_IMAGES.catedral,
  '/src/assets/images/route_circuito_chico_1795186771265.jpg': BARILOCHE_IMAGES.circuitoChico,
  '/src/assets/images/hero_bustillo_fordka_1795197435533.jpg': BARILOCHE_IMAGES.hero,
  '/src/assets/images/urban_centro_fordka_1795197436251.jpg': BARILOCHE_IMAGES.urban,
  '/src/assets/images/airport_brc_fordka_1795197435564.jpg': BARILOCHE_IMAGES.airport,
  '/src/assets/images/catedral_route_fordka_1795197436151.jpg': BARILOCHE_IMAGES.catedral,
  '/src/assets/images/circuito_chico_fordka_1795197435028.jpg': BARILOCHE_IMAGES.circuitoChico,
};

export function upgradeLegacyImageUrl(url: string | undefined): string {
  if (!url) return '';
  return LEGACY_IMAGE_UPGRADE_MAP[url] ?? url;
}

export const BARILOCHE_CENTER = { lat: -41.13347, lng: -71.31028 };

export const BARILOCHE_LANDMARKS: Array<{ id: string; label: string; point: BookingPoint }> = [
  {
    id: 'centro-civico',
    label: 'Centro Cívico',
    point: { address: 'Centro Cívico, San Carlos de Bariloche', lat: -41.13347, lng: -71.31028 },
  },
  {
    id: 'aeropuerto-brc',
    label: 'Aeropuerto BRC',
    point: {
      address: 'Aeropuerto Internacional Teniente Luis Candelaria (BRC)',
      lat: -41.15116,
      lng: -71.15754,
    },
  },
  {
    id: 'cerro-catedral',
    label: 'Base Cerro Catedral',
    point: {
      address: 'Base Cerro Catedral, Villa Catedral, Bariloche',
      lat: -41.16422,
      lng: -71.44048,
    },
  },
  {
    id: 'llao-llao',
    label: 'Hotel Llao Llao / Puerto Pañuelo',
    point: {
      address: 'Av. Exequiel Bustillo Km 25, Puerto Pañuelo, Bariloche',
      lat: -41.05582,
      lng: -71.53371,
    },
  },
  {
    id: 'colonia-suiza',
    label: 'Colonia Suiza',
    point: {
      address: 'Colonia Suiza, San Carlos de Bariloche',
      lat: -41.09681,
      lng: -71.50592,
    },
  },
];

export const DEFAULT_NIGHT_TARIFF: NightTariffConfig = {
  enabled: true,
  startHour: 22,
  endHour: 6,
  surchargePercent: 20,
  applyCategories: ['urban', 'airport', 'excursion'],
};

export const DEFAULT_TRIP_EXTRAS: TripExtraConfig[] = [
  {
    id: 'ski_rack',
    label: {
      es: 'Porta-esquís / snowboard',
      pt: 'Suporte para esqui / snowboard',
      en: 'Ski & snowboard rack',
    },
    priceArs: 4500,
    active: true,
  },
  {
    id: 'child_seat',
    label: {
      es: 'Silla infantil certificada',
      pt: 'Cadeirinha infantil certificada',
      en: 'Certified child seat',
    },
    priceArs: 3000,
    active: true,
  },
  {
    id: 'airport_wait',
    label: {
      es: 'Espera por demora de vuelo',
      pt: 'Espera por atraso de voo',
      en: 'Flight delay waiting cover',
    },
    priceArs: 3800,
    active: true,
  },
];

export const CIRCUITO_CHICO_STOPS: RouteWaypoint[] = [
  {
    id: 'cc-km17',
    label: 'Av. Bustillo Km 17 / Cerro Campanario',
    address: 'Av. Exequiel Bustillo Km 17, Base Cerro Campanario, Bariloche',
    lat: -41.0753,
    lng: -71.4774,
  },
  {
    id: 'cc-puente-moreno',
    label: 'Puente Lago Moreno',
    address: 'Puente Lago Moreno, RP 77 Circuito Chico, Bariloche',
    lat: -41.0689,
    lng: -71.4824,
  },
  {
    id: 'cc-punto-panoramico',
    label: 'Punto Panorámico',
    address: 'Punto Panorámico Circuito Chico, RP 77, Bariloche',
    lat: -41.0808,
    lng: -71.5342,
  },
  {
    id: 'cc-patagonia',
    label: 'Cervecería Patagonia',
    address: 'Cervecería Patagonia, Circuito Chico Km 24.7, Bariloche',
    lat: -41.0827,
    lng: -71.5369,
  },
  {
    id: 'cc-bahia-lopez',
    label: 'Arroyo y Bahía López',
    address: 'Bahía López, Circuito Chico RP 77, Bariloche',
    lat: -41.0528,
    lng: -71.5833,
  },
  {
    id: 'cc-la-angostura',
    label: 'Puente Arroyo La Angostura',
    address: 'Puente Arroyo La Angostura, Circuito Chico RP 77, Bariloche',
    lat: -41.0512,
    lng: -71.5675,
  },
  {
    id: 'cc-villa-tacul',
    label: 'Villa Tacul',
    address: 'Villa Tacul, Parque Municipal Llao Llao, Bariloche',
    lat: -41.0483,
    lng: -71.5583,
  },
  {
    id: 'cc-llao-llao',
    label: 'Hotel Llao Llao / Puerto Pañuelo',
    address: 'Hotel Llao Llao, Av. Exequiel Bustillo Km 25, Bariloche',
    lat: -41.0533,
    lng: -71.5312,
  },
  {
    id: 'cc-capilla',
    label: 'Capilla San Eduardo',
    address: 'Capilla San Eduardo, Península Llao Llao, Bariloche',
    lat: -41.0547,
    lng: -71.5277,
  },
];

export const DEFAULT_HOME_LAYOUT: HomeBlockConfig[] = [
  { key: 'hero', enabled: true, order: 1 },
  {
    key: 'quoter',
    enabled: true,
    order: 2,
    eyebrow: {
      es: 'Cotizador en vivo · Google Maps',
      pt: 'Cotação ao vivo · Google Maps',
      en: 'Live Fare Quoter · Google Maps',
    },
    title: {
      es: 'Calculá tu viaje real por Bariloche',
      pt: 'Calcule sua viagem real em Bariloche',
      en: 'Calculate your real ride across Bariloche',
    },
    lead: {
      es: 'Elegí origen y destino sobre Bariloche, compará vehículos y confirmá con tarifa transparente antes de subir.',
      pt: 'Escolha origem e destino em Bariloche, compare veículos e confirme com tarifa transparente antes de embarcar.',
      en: 'Pick origin and destination across Bariloche, compare vehicles, and lock in an upfront fare before boarding.',
    },
  },
  {
    key: 'services',
    enabled: true,
    order: 3,
    eyebrow: {
      es: 'Flota habilitada',
      pt: 'Frota licenciada',
      en: 'Licensed Fleet',
    },
    title: {
      es: 'Servicios pensados para cada camino patagónico',
      pt: 'Serviços pensados para cada estrada patagônica',
      en: 'Transport tiers built for every Patagonian road',
    },
    lead: {
      es: 'Desde traslados ágiles en el centro hasta unidades 4x4 con cadenas para Cerro Catedral y vans familiares.',
      pt: 'De viagens ágeis no centro a SUVs 4x4 com correntes para o Cerro Catedral e vans familiares.',
      en: 'From quick urban rides downtown to snow-equipped 4x4 SUVs for Cerro Catedral and spacious touring vans.',
    },
  },
  {
    key: 'routes',
    enabled: true,
    order: 4,
    eyebrow: {
      es: 'Trayectos emblemáticos',
      pt: 'Rotas emblemáticas',
      en: 'Signature Routes',
    },
    title: {
      es: 'Rutas más solicitadas en San Carlos de Bariloche',
      pt: 'Rotas mais procuradas em San Carlos de Bariloche',
      en: 'Most requested routes in San Carlos de Bariloche',
    },
    lead: {
      es: 'Cargá cualquiera de estos recorridos directamente en el cotizador con un clic.',
      pt: 'Carregue qualquer um desses roteiros diretamente no cotador com um clique.',
      en: 'Load any signature Bariloche route straight into the live quoter with one click.',
    },
  },
  {
    key: 'features',
    enabled: false,
    order: 5,
    eyebrow: {
      es: 'Por qué elegirnos',
      pt: 'Por que nos escolher',
      en: 'Why ride with us',
    },
    title: {
      es: 'Traslados pensados para el clima y las rutas de Bariloche',
      pt: 'Transfers preparados para o clima e as estradas de Bariloche',
      en: 'Private mobility built for Bariloche weather and roads',
    },
    lead: {
      es: 'Operación local todo el año con seguimiento de vuelos, cadenas para nieve y tarifas claras.',
      pt: 'Operação local o ano todo com monitoramento de voos, correntes para neve e tarifas transparentes.',
      en: 'Year-round local service with live flight tracking, snow chains, and upfront pricing.',
    },
  },
  {
    key: 'faq',
    enabled: true,
    order: 6,
    eyebrow: {
      es: 'Preguntas frecuentes',
      pt: 'Perguntas frequentes',
      en: 'Frequently asked questions',
    },
    title: {
      es: 'Dudas habituales antes de viajar por Bariloche',
      pt: 'Dúvidas comuns antes de viajar por Bariloche',
      en: 'Common questions before booking in Bariloche',
    },
    lead: {
      es: 'Respuestas claras sobre vuelos en Aeropuerto BRC, equipamiento de invierno, circuitos y pagos.',
      pt: 'Respostas claras sobre voos no Aeroporto BRC, equipamentos de inverno, circuitos e pagamentos.',
      en: 'Clear answers about BRC Airport pickups, winter gear, scenic circuits, and payments.',
    },
  },
  {
    key: 'ctaBanner',
    enabled: false,
    order: 7,
    eyebrow: {
      es: 'Atención directa',
      pt: 'Atendimento direto',
      en: 'Direct dispatch',
    },
    title: {
      es: '¿Viajás en grupo o necesitás coordinar varios días de esquí?',
      pt: 'Viaja em grupo ou precisa coordenar vários dias de esqui?',
      en: 'Traveling as a group or planning multi-day ski transfers?',
    },
    lead: {
      es: 'Armamos itinerarios a medida para familias, equipos de montaña y traslados corporativos.',
      pt: 'Montamos roteiros sob medida para famílias, equipes de montanha e traslados corporativos.',
      en: 'We arrange tailored itineraries for families, ski groups, and corporate transfers.',
    },
  },
  {
    key: 'customBlock',
    enabled: false,
    order: 8,
    eyebrow: {
      es: 'Información útil',
      pt: 'Informação útil',
      en: 'Helpful information',
    },
    title: {
      es: 'Recomendaciones para tu estadía en la Patagonia',
      pt: 'Recomendações para sua estadia na Patagônia',
      en: 'Recommendations for your stay in Patagonia',
    },
    lead: {
      es: 'Horarios sugeridos, equipaje permitido y consejos locales para moverte sin contratiempos.',
      pt: 'Horários sugeridos, bagagem permitida e dicas locais para se locomover sem imprevistos.',
      en: 'Suggested schedules, luggage allowances, and local tips for smooth mountain travel.',
    },
  },
  {
    key: 'editorial',
    enabled: true,
    order: 9,
    eyebrow: {
      es: 'Guía y empresa',
      pt: 'Guia e empresa',
      en: 'About & Local Guide',
    },
    title: {
      es: 'Conocé Bariloche y nuestra historia',
      pt: 'Conheça Bariloche e nossa história',
      en: 'Explore Bariloche & our local story',
    },
    lead: {
      es: 'Artículos, guías locales y páginas institucionales administradas desde el CMS.',
      pt: 'Artigos, guias locais e páginas institucionais gerenciadas pelo CMS.',
      en: 'Local travel guides, stories, and company pages managed straight from the CMS.',
    },
  },
  {
    key: 'reviews',
    enabled: true,
    order: 10,
    eyebrow: {
      es: 'Pasajeros verificados',
      pt: 'Passageiros verificados',
      en: 'Verified Passengers',
    },
    title: {
      es: 'Experiencias reales de quienes ya viajaron con nosotros',
      pt: 'Experiências reais de quem já viajou conosco',
      en: 'Real feedback from travelers across Bariloche',
    },
    lead: {
      es: 'Cada comentario es moderado por nuestro equipo antes de publicarse.',
      pt: 'Cada comentário passa pela moderação da nossa equipe antes de ser publicado.',
      en: 'Every passenger review is reviewed by our local team before publication.',
    },
  },
];

export const DEFAULT_FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq_brc_flight',
    question: {
      es: '¿Qué pasa si mi vuelo al Aeropuerto BRC se demora?',
      pt: 'O que acontece se meu voo para o Aeroporto BRC atrasar?',
      en: 'What happens if my flight to BRC Airport is delayed?',
    },
    answer: {
      es: 'Monitoreamos tu número de vuelo en tiempo real para ajustar el horario de recogida sin costo extra por espera razonable. Si querés cobertura extendida por demoras largas, podés tildar el adicional al cotizar.',
      pt: 'Monitoramos o número do seu voo em tempo real para ajustar o horário de embarque. Para atrasos prolongados, você pode incluir a cobertura estendida ao cotar.',
      en: 'We track your flight number in real time and adjust pickup accordingly. For extended tarmac or airline delays, you can add the flight-delay cover extra when quoting.',
    },
    active: true,
  },
  {
    id: 'faq_winter_gear',
    question: {
      es: '¿Tienen porta-esquís, cadenas para nieve y silla infantil?',
      pt: 'Vocês têm suporte para esquis, correntes para neve e cadeirinha infantil?',
      en: 'Do you carry ski racks, snow chains, and child seats?',
    },
    answer: {
      es: 'Sí. Durante la temporada invernal nuestras unidades 4x4 y Vans circulan con neumáticos y cadenas reglamentarias. Podés sumar porta-esquís/snowboard y silla infantil certificada directamente en el cotizador.',
      pt: 'Sim. No inverno nossos SUVs 4x4 e Vans contam com pneus e correntes regulamentares, e você pode adicionar suporte para esqui/snowboard e cadeirinha no cotador.',
      en: 'Yes. In winter our 4x4 SUVs and Vans carry snow tires and chains, and you can add ski/snowboard racks and certified child seats right in the quoter.',
    },
    active: true,
  },
  {
    id: 'faq_circuito_chico',
    question: {
      es: '¿Cómo funciona la excursión privada a Circuito Chico con paradas?',
      pt: 'Como funciona o passeio privativo pelo Circuito Chico com paradas?',
      en: 'How does the private Circuito Chico multi-stop tour work?',
    },
    answer: {
      es: 'Cargando Circuito Chico en el cotizador recorrés los 42 km completos con paradas en miradores (Punto Panorámico, Bahía López, Villa Tacul, Hotel Llao Llao y Capilla San Eduardo) y tiempo de espera incluido, pudiendo elegir tu hotel como punto de partida.',
      pt: 'Ao selecionar Circuito Chico no cotador, você percorre os 42 km completos com paradas nos principais mirantes e tempo de espera incluído, podendo sair do seu hotel.',
      en: 'Selecting Circuito Chico quotes the full 42 km loop with scenic stops (Punto Panorámico, Bahía López, Villa Tacul, Llao Llao, Capilla San Eduardo) and waiting time included, with optional hotel pickup.',
    },
    active: true,
  },
  {
    id: 'faq_payments',
    question: {
      es: '¿Qué medios de pago aceptan y cuándo se aplica la tarifa nocturna?',
      pt: 'Quais formas de pagamento aceitam e quando vale a tarifa noturna?',
      en: 'Which payment methods do you accept and when does night tariff apply?',
    },
    answer: {
      es: 'Podés abonar con tarjeta, Mercado Pago o efectivo en pesos argentinos al finalizar el viaje. La tarifa nocturna se calcula automáticamente según la hora local de Bariloche configurada para viajes nocturnos.',
      pt: 'Aceitamos cartão, Mercado Pago ou dinheiro em pesos argentinos ao final da viagem. A tarifa noturna é calculada automaticamente conforme o horário local de Bariloche.',
      en: 'You can pay by card, Mercado Pago, or cash in ARS upon drop-off. Night tariff is calculated automatically based on Bariloche local time.',
    },
    active: true,
  },
];

export const DEFAULT_FEATURE_ITEMS: FeatureItem[] = [
  {
    id: 'feat_map_price',
    icon: 'map',
    title: {
      es: 'Tarifa cerrada antes de subir',
      pt: 'Tarifa definida antes de embarcar',
      en: 'Upfront price before boarding',
    },
    description: {
      es: 'Calculamos distancia real sobre el mapa vial de Bariloche y te mostramos el total en ARS desde el inicio.',
      pt: 'Calculamos a distância real no mapa rodoviário de Bariloche com total transparente em ARS.',
      en: 'We compute real driving distance across Bariloche roads and lock in your ARS fare upfront.',
    },
    active: true,
  },
  {
    id: 'feat_snow',
    icon: 'snowflake',
    title: {
      es: 'Equipados para montaña y nieve',
      pt: 'Equipados para montanha e neve',
      en: 'Mountain & winter ready',
    },
    description: {
      es: 'Unidades estándar, SUV 4x4 y Vans turísticas con porta-esquís y preparación para subidas a Cerro Catedral.',
      pt: 'Sedãs, SUVs 4x4 e Vans turísticas com suporte de esqui e preparo para o Cerro Catedral.',
      en: 'Sedans, 4x4 SUVs, and touring vans with ski racks ready for Cerro Catedral ascents.',
    },
    active: true,
  },
  {
    id: 'feat_brc',
    icon: 'plane',
    title: {
      es: 'Seguimiento de vuelos BRC 24 hs',
      pt: 'Monitoramento de voos BRC 24h',
      en: '24/7 BRC flight tracking',
    },
    description: {
      es: 'Coordinamos tu recepción en el Aeropuerto Teniente Luis Candelaria incluso en arribos de madrugada.',
      pt: 'Coordenamos seu embarque no Aeroporto BRC mesmo em chegadas de madrugada.',
      en: 'We coordinate airport arrivals at Teniente Luis Candelaria including late-night flights.',
    },
    active: true,
  },
  {
    id: 'feat_driver',
    icon: 'shield',
    title: {
      es: 'Conductores locales habilitados',
      pt: 'Motoristas locais habilitados',
      en: 'Licensed local drivers',
    },
    description: {
      es: 'Conocimiento experto de Av. Bustillo, Pioneros, Circuito Chico, Colonia Suiza y caminos lacustres.',
      pt: 'Conhecimento local da Av. Bustillo, Pioneros, Circuito Chico, Colônia Suíça e lagos.',
      en: 'Experienced local drivers across Bustillo Ave, Pioneros, Circuito Chico, and Colonia Suiza.',
    },
    active: true,
  },
];

export const DEFAULT_EXTRA_BLOCKS: ExtraBlocksContent = {
  faqItems: DEFAULT_FAQ_ITEMS,
  featureItems: DEFAULT_FEATURE_ITEMS,
  ctaBanner: {
    eyebrow: {
      es: 'Coordinación directa en Bariloche',
      pt: 'Coordenação direta em Bariloche',
      en: 'Direct local dispatch in Bariloche',
    },
    title: {
      es: '¿Necesitás un traslado a medida o varios días de montaña?',
      pt: 'Precisa de um transfer sob medida ou vários dias de montanha?',
      en: 'Need a custom itinerary or multi-day mountain transfers?',
    },
    body: {
      es: 'Calculá tu recorrido en segundos desde el cotizador o escribinos por WhatsApp para coordinar horarios especiales, grupos o equipamiento de esquí.',
      pt: 'Calcule sua rota em segundos no cotador ou chame no WhatsApp para horários especiais, grupos ou equipamentos de esqui.',
      en: 'Quote your route in seconds or message us on WhatsApp to arrange custom schedules, groups, or ski gear.',
    },
    buttonLabel: {
      es: 'Cotizar traslado ahora',
      pt: 'Cotar viagem agora',
      en: 'Quote a ride now',
    },
    actionType: 'quoter',
  },
  customBlock: {
    body: {
      es: '<h3>Equipaje y traslados en temporada alta</h3><p>Cada vehículo detalla su capacidad máxima de pasajeros y valijas en el cotizador. Si viajás con tablas de snowboard, esquís o cochecitos plegables, seleccionalo en los adicionales o indicanos en las notas de tu reserva.</p>',
      pt: '<h3>Bagagem e transfers na alta temporada</h3><p>Cada veículo informa sua capacidade máxima de passageiros e malas no cotador. Se viajar com pranchas ou esquis, selecione o adicional ou informe nas observações.</p>',
      en: '<h3>Luggage & peak-season travel</h3><p>Each vehicle shows passenger and luggage capacity in the quoter. If traveling with skis, snowboards, or strollers, tick the matching extra or note it at checkout.</p>',
    },
  },
};

export const DEFAULT_SPLIT_MEDIA: SplitMediaConfig = {
  imageUrl: BARILOCHE_IMAGES.catedral,
  imageMediaId: '',
  imageAlt: {
    es: 'Vehículo privado rumbo a Cerro Catedral en Bariloche',
    pt: 'Veículo privativo rumo ao Cerro Catedral em Bariloche',
    en: 'Private vehicle heading to Cerro Catedral in Bariloche',
  },
  imagePosition: 'right',
  body: {
    es: '<h3>Atención personalizada en cada trayecto</h3><p>Coordinamos horarios flexibles de retiro en hoteles, cabañas, centros de esquí y puertos lacustres de San Carlos de Bariloche.</p><ul><li>Vehículos calefaccionados con espacio real para equipaje</li><li>Seguimiento por WhatsApp antes de cada recogida</li></ul>',
    pt: '<h3>Atendimento personalizado em cada trajeto</h3><p>Coordenamos horários flexíveis de embarque em hotéis, cabanas, estações de esqui e portos de Bariloche.</p>',
    en: '<h3>Dedicated service on every trip</h3><p>We arrange flexible pickups at hotels, cabins, ski bases, and lake ports across San Carlos de Bariloche.</p>',
  },
  buttonLabel: {
    es: 'Cotizar este traslado',
    pt: 'Cotar este traslado',
    en: 'Quote this transfer',
  },
};

export function createDefaultSiteBlock(
  id: string,
  blockType: DynamicBlockType,
  enabled = true
): SiteBlockDocument {
  return {
    id,
    blockType,
    enabled,
    faqItems: DEFAULT_FAQ_ITEMS.map((item) => ({ ...item })),
    featureItems: DEFAULT_FEATURE_ITEMS.map((item) => ({ ...item })),
    ctaBanner: { ...DEFAULT_EXTRA_BLOCKS.ctaBanner },
    customBody: { ...DEFAULT_EXTRA_BLOCKS.customBlock.body },
    splitMedia: { ...DEFAULT_SPLIT_MEDIA },
    tintBg: blockType === 'features' || blockType === 'customBlock',
  };
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  siteName: 'Fedetelleva',
  logoMediaId: '',
  logoUrl: '',
  logoAlt: 'Fedetelleva Bariloche',
  faviconMediaId: '',
  faviconUrl: '',
  theme: {
    primaryHex: '#0F4C81',
    secondaryHex: '#2D5A4C',
    accentHex: '#C86419',
  },
  seo: {
    metaTitle: {
      es: 'Fedetelleva.com.ar — Transporte Privado y Reservas en Bariloche',
      pt: 'Fedetelleva.com.ar — Transporte Privado e Reservas em Bariloche',
      en: 'Fedetelleva.com.ar — Private Transfers & Local Rides in Bariloche',
    },
    metaDescription: {
      es: 'Viajes urbanos punto a punto, traslados al Aeropuerto BRC y excursiones privadas a Cerro Catedral y Circuito Chico en San Carlos de Bariloche.',
      pt: 'Viagens urbanas ponto a ponto, transfers para o Aeroporto BRC e passeios privados ao Cerro Catedral e Circuito Chico em Bariloche.',
      en: 'Point-to-point urban rides, BRC Airport transfers, and private Cerro Catedral & Circuito Chico excursions in San Carlos de Bariloche.',
    },
    keywords: {
      es: 'transporte bariloche, traslado aeropuerto brc, remis bariloche, cerro catedral transfer, fedetelleva',
      pt: 'transfer bariloche, aeroporto brc, transporte privado bariloche, cerro catedral, fedetelleva',
      en: 'bariloche transfers, brc airport shuttle, bariloche private driver, cerro catedral transport',
    },
    ogImageUrl: BARILOCHE_IMAGES.hero,
    ogMediaId: '',
  },
  hero: {
    kicker: {
      es: 'San Carlos de Bariloche · Patagonia Argentina',
      pt: 'San Carlos de Bariloche · Patagônia Argentina',
      en: 'San Carlos de Bariloche · Patagonia, Argentina',
    },
    headline: {
      es: 'Movilidad privada en Bariloche con tarifa real antes de subir.',
      pt: 'Mobilidade privada em Bariloche com tarifa real antes de embarcar.',
      en: 'Private rides across Bariloche with live upfront fares.',
    },
    subheadline: {
      es: 'Cotizá tu recorrido sobre el mapa local, elegí vehículo urbano, 4x4 para montaña o van turística y reservá directo con pago seguro.',
      pt: 'Calcule sua rota no mapa local, escolha veículo urbano, 4x4 para neve ou van turística e reserve online com pagamento seguro.',
      en: 'Estimate your real road route on the local map, choose an urban sedan, mountain 4x4, or touring van, and confirm online in seconds.',
    },
    ctaLabel: {
      es: 'Cotizar y reservar viaje',
      pt: 'Calcular e reservar viagem',
      en: 'Estimate & book a ride',
    },
    imageUrl: BARILOCHE_IMAGES.hero,
    imageMediaId: '',
  },
  contact: {
    phone: '+54 9 294 455-8210',
    whatsapp: '+5492944558210',
    email: 'reservas@fedetelleva.com.ar',
    address: 'Mitre 340, San Carlos de Bariloche, Río Negro',
    hours: {
      es: 'Operación diaria 24 hs · Seguimiento de vuelos BRC',
      pt: 'Operação diária 24h · Monitoramento de voos BRC',
      en: '24/7 daily service · Live BRC flight tracking',
    },
  },
  layout: DEFAULT_HOME_LAYOUT,
  nightTariff: DEFAULT_NIGHT_TARIFF,
  tripExtras: DEFAULT_TRIP_EXTRAS,
  extraBlocks: DEFAULT_EXTRA_BLOCKS,
};

export const DEFAULT_SERVICES: ServiceTier[] = [
  {
    id: 'srv-urban-standard',
    category: 'urban',
    vehicleTier: 'standard',
    name: {
      es: 'Urbano Estándar',
      pt: 'Urbano Padrão',
      en: 'Urban Standard',
    },
    description: {
      es: 'Sedán ágil y calefaccionado para traslados punto a punto en Centro, Av. Bustillo, Pioneros y barrios de Bariloche.',
      pt: 'Sedã ágil e aquecido para viagens ponto a ponto no Centro, Av. Bustillo, Pioneros e bairros de Bariloche.',
      en: 'Heated modern sedan for fast point-to-point trips across Downtown, Bustillo Ave, Pioneros, and Bariloche neighborhoods.',
    },
    baseFareArs: 4200,
    perKmArs: 1150,
    perMinArs: 180,
    maxPassengers: 4,
    maxLuggage: 3,
    imageUrl: BARILOCHE_IMAGES.urban,
    imageMediaId: '',
    active: true,
    sortOrder: 1,
  },
  {
    id: 'srv-airport-suv',
    category: 'airport',
    vehicleTier: 'suv4x4',
    name: {
      es: 'Patagonia Confort / 4x4',
      pt: 'Patagônia Conforto / 4x4',
      en: 'Patagonia Comfort / AWD 4x4',
    },
    description: {
      es: 'SUV con tracción integral, cadenas y amplio baúl. Ideal para Aeropuerto BRC, subidas a Cerro Catedral y días de nieve.',
      pt: 'SUV com tração 4x4, correntes e amplo porta-malas. Ideal para Aeroporto BRC, Cerro Catedral e dias de neve.',
      en: 'All-wheel-drive SUV with snow gear and generous trunk space. Built for BRC Airport pickups, Cerro Catedral, and winter roads.',
    },
    baseFareArs: 6800,
    perKmArs: 1480,
    perMinArs: 230,
    maxPassengers: 4,
    maxLuggage: 4,
    imageUrl: BARILOCHE_IMAGES.airport,
    imageMediaId: '',
    active: true,
    sortOrder: 2,
  },
  {
    id: 'srv-excursion-van',
    category: 'excursion',
    vehicleTier: 'van',
    name: {
      es: 'Van Turística Cordillerana',
      pt: 'Van Turística da Cordilheira',
      en: 'Andean Touring Van',
    },
    description: {
      es: 'Vehículo espacioso para familias y grupos hasta 6 pasajeros con porta-esquís, paradas panorámicas y chofer anfitrión local.',
      pt: 'Veículo espaçoso para famílias e grupos de até 6 passageiros com suporte de esqui, paradas panorâmicas e motorista local.',
      en: 'Spacious touring van for families and groups up to 6 passengers with ski racks, scenic stops, and a local host driver.',
    },
    baseFareArs: 10500,
    perKmArs: 1850,
    perMinArs: 290,
    maxPassengers: 6,
    maxLuggage: 6,
    imageUrl: BARILOCHE_IMAGES.catedral,
    imageMediaId: '',
    active: true,
    sortOrder: 3,
  },
];

export const DEFAULT_ROUTES: FeaturedRoute[] = [
  {
    id: 'rt-brc-centro',
    category: 'airport',
    title: {
      es: 'Aeropuerto BRC → Centro Cívico',
      pt: 'Aeroporto BRC → Centro Cívico',
      en: 'BRC Airport → Civic Center',
    },
    description: {
      es: 'Recepción puntual en arribos con cartel y seguimiento de vuelo en vivo. Tarifa fija promocional sin sorpresas.',
      pt: 'Recepção pontual no desembarque com monitoramento de voo ao vivo. Tarifa fixa promocional sem surpresas.',
      en: 'Meet-and-greet at arrivals with live flight monitoring and transparent flat-rate transfer to downtown.',
    },
    originName: BARILOCHE_LANDMARKS[1].point.address,
    originLat: BARILOCHE_LANDMARKS[1].point.lat,
    originLng: BARILOCHE_LANDMARKS[1].point.lng,
    destinationName: BARILOCHE_LANDMARKS[0].point.address,
    destinationLat: BARILOCHE_LANDMARKS[0].point.lat,
    destinationLng: BARILOCHE_LANDMARKS[0].point.lng,
    fixedFareArs: 28500,
    estimatedMin: 25,
    imageUrl: BARILOCHE_IMAGES.airport,
    imageMediaId: '',
    active: true,
    sortOrder: 1,
  },
  {
    id: 'rt-centro-catedral',
    category: 'excursion',
    title: {
      es: 'Centro → Base Cerro Catedral',
      pt: 'Centro → Base Cerro Catedral',
      en: 'Downtown → Cerro Catedral Base',
    },
    description: {
      es: 'Subida directa a la base del centro de esquí y trekking en unidades preparadas para hielo, nieve y equipamiento.',
      pt: 'Subida direta à base da estação de esqui em veículos preparados para neve, gelo e equipamentos.',
      en: 'Direct transfer to the ski and trekking base in winter-ready vehicles equipped for skis and snowboards.',
    },
    originName: BARILOCHE_LANDMARKS[0].point.address,
    originLat: BARILOCHE_LANDMARKS[0].point.lat,
    originLng: BARILOCHE_LANDMARKS[0].point.lng,
    destinationName: BARILOCHE_LANDMARKS[2].point.address,
    destinationLat: BARILOCHE_LANDMARKS[2].point.lat,
    destinationLng: BARILOCHE_LANDMARKS[2].point.lng,
    fixedFareArs: 32000,
    estimatedMin: 30,
    imageUrl: BARILOCHE_IMAGES.catedral,
    imageMediaId: '',
    active: true,
    sortOrder: 2,
  },
  {
    id: 'rt-circuito-chico',
    category: 'excursion',
    title: {
      es: 'Circuito Chico completo (~42 km)',
      pt: 'Circuito Chico completo (~42 km)',
      en: 'Full Circuito Chico Scenic Loop (~42 km)',
    },
    description: {
      es: 'Vuelta circular desde Km 17 Av. Bustillo pasando por Puente Lago Moreno, Punto Panorámico, Cervecería Patagonia, Bahía López, Arroyo La Angostura, Villa Tacul, Hotel Llao Llao, Capilla San Eduardo y Cerro Campanario.',
      pt: 'Roteiro circular saindo do Km 17 da Av. Bustillo passando pela Ponte Lago Moreno, Ponto Panorâmico, Cervejaria Patagonia, Bahía López, Arroyo La Angostura, Villa Tacul, Hotel Llao Llao, Capela San Eduardo e Cerro Campanario.',
      en: 'Complete scenic loop from Bustillo Km 17 via Lake Moreno Bridge, Panoramic Point, Patagonia Brewery, Bahia Lopez, La Angostura stream, Villa Tacul, Hotel Llao Llao, San Eduardo Chapel, and Cerro Campanario.',
    },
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
    fixedFareArs: 0,
    estimatedMin: 150,
    imageUrl: BARILOCHE_IMAGES.circuitoChico,
    imageMediaId: '',
    active: true,
    sortOrder: 3,
  },
  {
    id: 'rt-urbano-colonia',
    category: 'urban',
    title: {
      es: 'Centro Cívico → Colonia Suiza',
      pt: 'Centro Cívico → Colônia Suíça',
      en: 'Civic Center → Colonia Suiza',
    },
    description: {
      es: 'Traslado directo hacia el curanto tradicional, cervecerías artesanales y ferias de montaña con regreso coordinado.',
      pt: 'Transfer direto para o curanto tradicional, cervejarias artesanais e feiras de montanha com retorno combinado.',
      en: 'Direct ride to historic Colonia Suiza craft markets, mountain breweries, and traditional Patagonian dining.',
    },
    originName: BARILOCHE_LANDMARKS[0].point.address,
    originLat: BARILOCHE_LANDMARKS[0].point.lat,
    originLng: BARILOCHE_LANDMARKS[0].point.lng,
    destinationName: BARILOCHE_LANDMARKS[4].point.address,
    destinationLat: BARILOCHE_LANDMARKS[4].point.lat,
    destinationLng: BARILOCHE_LANDMARKS[4].point.lng,
    fixedFareArs: 0,
    estimatedMin: 35,
    imageUrl: BARILOCHE_IMAGES.urban,
    imageMediaId: '',
    active: true,
    sortOrder: 4,
  },
];

export const DEFAULT_CMS_SECTIONS: CmsSection[] = [
  {
    id: 'sec-quienes-somos',
    slug: 'quienes-somos',
    title: {
      es: 'Quiénes somos',
      pt: 'Quem somos',
      en: 'About us',
    },
    description: {
      es: 'Conocé al equipo local detrás de Fedetelleva, nuestra flota habilitada y cómo garantizamos seguridad en cada camino de la cordillera.',
      pt: 'Conheça a equipe local da Fedetelleva, nossa frota habilitada e como garantimos segurança em cada estrada da cordilheira.',
      en: 'Meet the local Bariloche team behind Fedetelleva, our licensed fleet, and our mountain safety standards.',
    },
    sortOrder: 1,
    showInNav: true,
    status: 'published',
  },
  {
    id: 'sec-historia',
    slug: 'historia',
    title: {
      es: 'Nuestra historia',
      pt: 'Nossa história',
      en: 'Our story',
    },
    description: {
      es: 'Cómo nació Fedetelleva en San Carlos de Bariloche y nuestra evolución hacia la reserva digital transparente.',
      pt: 'Como nasceu a Fedetelleva em San Carlos de Bariloche e nossa evolução para reservas digitais transparentes.',
      en: 'How Fedetelleva started in San Carlos de Bariloche and evolved into transparent digital ride booking.',
    },
    sortOrder: 2,
    showInNav: true,
    status: 'published',
  },
];

export const DEFAULT_CMS_PAGES: CmsPage[] = [
  {
    id: 'pg-equipo-bariloche',
    sectionId: 'sec-quienes-somos',
    slug: 'equipo-y-habilitaciones',
    title: {
      es: 'Choferes locales habilitados y flota preparada para montaña',
      pt: 'Motoristas locais habilitados e frota preparada para montanha',
      en: 'Licensed local drivers and winter-ready mountain fleet',
    },
    excerpt: {
      es: 'Todos nuestros conductores residen en Bariloche, conocen cada desvío ante nevadas y operan con seguro de pasajeros al día.',
      pt: 'Todos os nossos motoristas moram em Bariloche, conhecem cada desvio na neve e operam com seguro completo.',
      en: 'Every driver lives in Bariloche, knows mountain weather conditions firsthand, and operates fully insured vehicles.',
    },
    body: {
      es: '<h2>Conductores anfitriones todo el año</h2><p>En <strong>Fedetelleva</strong> trabajamos con choferes que viven en San Carlos de Bariloche y conocen cada tramo de la cordillera durante las cuatro estaciones.</p><h3>Equipamiento invernal y habilitaciones</h3><ul><li><strong>Neumáticos adecuados</strong> y cadenas reglamentarias para nieve y hielo en Cerro Catedral.</li><li><strong>Calefacción bi-zona</strong> y baúles preparados para valijas grandes y tablas de esquí.</li><li><strong>Seguro de pasajeros vigente</strong> y verificación técnica actualizada.</li></ul><p>Creemos en la hospitalidad simple y directa: <strong>precio claro antes de subir</strong>, puntualidad verificable y comunicación por WhatsApp ante cualquier cambio de vuelo o clima.</p>',
      pt: '<h2>Motoristas locais o ano inteiro</h2><p>Na <strong>Fedetelleva</strong> trabalhamos com motoristas que moram em San Carlos de Bariloche e conhecem cada trecho da cordilheira nas quatro estações.</p><h3>Equipamento de inverno e segurança</h3><ul><li><strong>Pneus adequados</strong> e correntes obrigatórias para neve e gelo no Cerro Catedral.</li><li><strong>Aquecimento interno</strong> e porta-malas amplo para malas grandes e equipamentos de esqui.</li><li><strong>Seguro completo de passageiros</strong> e vistoria técnica em dia.</li></ul><p>Acreditamos em hospitalidade direta: <strong>preço claro antes de embarcar</strong> e acompanhamento pelo WhatsApp em caso de alteração de voo.</p>',
      en: '<h2>Year-round local host drivers</h2><p>At <strong>Fedetelleva</strong> we work with drivers who live in San Carlos de Bariloche and know every mountain corridor across all four seasons.</p><h3>Winter readiness & licensing</h3><ul><li><strong>Winter-rated tires</strong> and mandatory snow chains for Cerro Catedral ascents.</li><li><strong>Dual-zone heating</strong> and generous cargo space for ski bags and luggage.</li><li><strong>Full commercial passenger insurance</strong> and up-to-date safety inspections.</li></ul><p>We stand for straightforward Patagonian hospitality: <strong>clear upfront pricing</strong>, punctual pickups, and live WhatsApp coordination whenever flights or mountain weather shift.</p>',
    },
    category: 'Seguridad y Flota',
    tags: ['habilitación', 'nieve', 'choferes-locales'],
    imageUrl: BARILOCHE_IMAGES.catedral,
    imageMediaId: '',
    seoDescription: {
      es: 'Conocé la flota habilitada y el equipo de choferes locales de Fedetelleva en San Carlos de Bariloche.',
      pt: 'Conheça a frota habilitada e a equipe de motoristas locais da Fedetelleva em Bariloche.',
      en: 'Discover Fedetelleva licensed drivers and winter-ready mountain vehicles in Bariloche.',
    },
    sortOrder: 1,
    status: 'published',
  },
  {
    id: 'pg-origen-fedetelleva',
    sectionId: 'sec-historia',
    slug: 'desde-el-nahuel-huapi-al-mundo',
    title: {
      es: 'Desde las primeras rutas por Av. Bustillo hasta la reserva en vivo',
      pt: 'Das primeiras rotas na Av. Bustillo até a reserva ao vivo',
      en: 'From early Bustillo lakeside rides to live map booking',
    },
    excerpt: {
      es: 'Nacimos resolviendo traslados confiables para viajeros y vecinos que buscaban puntualidad sin tarifas impredecibles.',
      pt: 'Nascemos resolvendo transfers confiáveis para viajantes e moradores que buscavam pontualidade sem tarifas imprevisíveis.',
      en: 'Founded to bring punctual, upfront-priced local rides to travelers and Bariloche residents alike.',
    },
    body: {
      es: 'Fedetelleva comenzó hace más de ocho temporadas conectando cabañas del kilómetro 8 al 20 de Avenida Bustillo con el Centro Cívico y el Aeropuerto BRC. Con el crecimiento del turismo internacional de Brasil, Europa y todo el país, incorporamos cálculo real de rutas en mapa, múltiples medios de pago y atención en español, portugués e inglés.\n\nHoy combinamos el trato cálido de un chofer de confianza con la agilidad digital de las mejores apps de movilidad urbana.',
      pt: 'A Fedetelleva começou há mais de oito temporadas conectando cabanas da Avenida Bustillo ao Centro Cívico e ao Aeroporto BRC. Com o crescimento do turismo brasileiro e internacional, integramos cálculo real de rotas no mapa, múltiplos meios de pagamento e atendimento em português, espanhol e inglês.\n\nHoje unimos o acolhimento de um motorista de confiança com a agilidade digital de reserva imediata.',
      en: 'Fedetelleva started over eight seasons ago connecting lakeside cabins along Avenida Bustillo with Downtown Bariloche and BRC Airport. As regional and international tourism grew, we added real-time road routing, multi-payment checkout, and multilingual support in Spanish, Portuguese, and English.\n\nToday we combine the warmth of a trusted local driver with the speed and clarity of modern ride-hailing.',
    },
    category: 'Trayectoria',
    tags: ['bariloche', 'bustillo', 'historia'],
    imageUrl: BARILOCHE_IMAGES.circuitoChico,
    imageMediaId: '',
    seoDescription: {
      es: 'Historia y trayectoria de Fedetelleva conectando San Carlos de Bariloche con traslados seguros.',
      pt: 'História e trajetória da Fedetelleva conectando San Carlos de Bariloche com transfers seguros.',
      en: 'The story of Fedetelleva connecting San Carlos de Bariloche with reliable private transport.',
    },
    sortOrder: 1,
    status: 'published',
  },
  {
    id: 'pg-guia-aeropuerto',
    sectionId: 'sec-historia',
    slug: 'consejos-arribo-aeropuerto-brc',
    title: {
      es: 'Guía rápida para tu llegada al Aeropuerto BRC en temporada',
      pt: 'Guia rápido para sua chegada ao Aeroporto BRC na temporada',
      en: 'Quick arrival guide for BRC Airport during peak season',
    },
    excerpt: {
      es: 'Cómo coordinamos el seguimiento de tu vuelo, equipaje de esquí y tiempos reales hasta tu hotel sobre el lago.',
      pt: 'Como coordenamos o monitoramento do seu voo, bagagem de esqui e tempos reais até seu hotel.',
      en: 'How we handle flight tracking, ski luggage, and realistic travel times to lakeside hotels.',
    },
    body: {
      es: 'Al aterrizar en el Aeropuerto Internacional Teniente Luis Candelaria (BRC), el recorrido hasta el Centro Cívico demanda entre 22 y 30 minutos por Ruta 40 y Avenida Costanera, y hasta 50 minutos si te alojás en la zona de Llao Llao.\n\nAl reservar con anticipación en Fedetelleva e indicar tu número de vuelo, ajustamos automáticamente el horario de encuentro si la aerolínea presenta demoras, sin cargos adicionales por espera razonable.',
      pt: 'Ao desembarcar no Aeroporto Internacional de Bariloche (BRC), o trajeto até o Centro Cívico leva entre 22 e 30 minutos, e cerca de 50 minutos até a região do Llao Llao.\n\nReservando com antecedência na Fedetelleva e informando o número do voo, ajustamos automaticamente o encontro em caso de atrasos.',
      en: 'Upon landing at Bariloche International Airport (BRC), the drive to Civic Center takes 22 to 30 minutes and up to 50 minutes to the Llao Llao peninsula.\n\nWhen you book ahead on Fedetelleva and enter your flight number, we automatically adjust pickup timing for flight delays at no extra waiting hassle.',
    },
    category: 'Guía Local',
    tags: ['aeropuerto-brc', 'vuelos', 'turismo'],
    imageUrl: BARILOCHE_IMAGES.airport,
    imageMediaId: '',
    seoDescription: {
      es: 'Consejos prácticos para reservar traslado desde el Aeropuerto BRC hasta Bariloche y Cerro Catedral.',
      pt: 'Dicas práticas para reservar transfer do Aeroporto BRC até Bariloche e Cerro Catedral.',
      en: 'Practical tips for booking airport transfers from BRC to downtown Bariloche and Cerro Catedral.',
    },
    sortOrder: 2,
    status: 'published',
  },
];

export const DEFAULT_SEED_REVIEWS: Omit<Review, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    userId: 'seed-passenger-1',
    authorName: 'Lucía Fernández · Buenos Aires',
    bookingCode: 'FTL-842KLP',
    serviceCategory: 'airport',
    rating: 5,
    comment:
      'Nuestro vuelo a BRC se retrasó casi una hora y Fede ya nos esperaba en arribos con la camioneta impecable y calefaccionada. El precio fue exactamente el que marcaba el cotizador.',
    language: 'es',
    status: 'approved',
  },
  {
    userId: 'seed-passenger-2',
    authorName: 'Rafael Oliveira · São Paulo',
    bookingCode: 'FTL-391MQR',
    serviceCategory: 'excursion',
    rating: 5,
    comment:
      'Reservamos a 4x4 para subir ao Cerro Catedral com nossas pranchas de snowboard e fizemos o Circuito Chico no dia seguinte. Pontualidade exemplar e pagamento super simples.',
    language: 'pt',
    status: 'approved',
  },
  {
    userId: 'seed-passenger-3',
    authorName: 'Claire Henderson · Melbourne',
    bookingCode: 'FTL-619WXT',
    serviceCategory: 'urban',
    rating: 5,
    comment:
      'So easy to see the real route on the map and lock in our fare from Km 14 Bustillo to downtown dinner spots. Friendly local driver and spotless car.',
    language: 'en',
    status: 'approved',
  },
];

export const THEME_PRESETS = [
  {
    name: 'Nahuel Huapi (Patagonia Luminosa)',
    primaryHex: '#0F4C81',
    secondaryHex: '#2D5A4C',
    accentHex: '#C86419',
  },
  {
    name: 'Bosque de Arrayanes',
    primaryHex: '#1F5C4E',
    secondaryHex: '#3A4F63',
    accentHex: '#B85D19',
  },
  {
    name: 'Atardecer Cerro Otto',
    primaryHex: '#243B55',
    secondaryHex: '#6B4226',
    accentHex: '#D97706',
  },
  {
    name: 'Glaciar Tronador',
    primaryHex: '#155E75',
    secondaryHex: '#334155',
    accentHex: '#C2410C',
  },
];

export const TRIP_EXTRAS = DEFAULT_TRIP_EXTRAS.map((item) => ({
  id: item.id,
  priceArs: item.priceArs,
}));
