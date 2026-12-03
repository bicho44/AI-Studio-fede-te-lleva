import type { LangCode, LocalizedText } from '../types';

export function detectBrowserLanguage(): LangCode {
  try {
    const saved = window.localStorage.getItem('ftl_lang');
    if (saved === 'es' || saved === 'pt' || saved === 'en') {
      return saved;
    }
    const nav = (navigator.language || 'es').toLowerCase();
    if (nav.startsWith('pt')) return 'pt';
    if (nav.startsWith('en')) return 'en';
  } catch {
    // Ignore storage access errors in restricted frames
  }
  return 'es';
}

export function getLocalized(text: LocalizedText | undefined, lang: LangCode): string {
  if (!text) return '';
  return text[lang]?.trim() || text.es?.trim() || text.en?.trim() || text.pt?.trim() || '';
}

export interface UiDictionary {
  nav: {
    services: string;
    quoter: string;
    editorial: string;
    reviews: string;
    myTrips: string;
    admin: string;
    bookNow: string;
    signIn: string;
    signOut: string;
  };
  hero: {
    quickRoutesLabel: string;
    verifiedMetric1: string;
    verifiedMetric2: string;
    verifiedMetric3: string;
  };
  quoter: {
    sectionTitle: string;
    sectionLead: string;
    tabUrban: string;
    tabAirport: string;
    tabExcursion: string;
    originLabel: string;
    originHelp: string;
    originPlaceholder: string;
    destinationLabel: string;
    destinationHelp: string;
    destinationPlaceholder: string;
    swapTooltip: string;
    whenLabel: string;
    whenNow: string;
    whenSchedule: string;
    extrasLabel: string;
    extrasHelp: string;
    extraSki: string;
    extraChildSeat: string;
    extraAirportWait: string;
    landmarksLabel: string;
    calculatingRoute: string;
    routeSummary: string;
    distanceUnit: string;
    durationUnit: string;
    estimatedNote: string;
    vehiclesTitle: string;
    passengersCap: string;
    luggageCap: string;
    fixedPromoTag: string;
    selectVehicleCta: string;
    baseLabel: string;
    distanceLabel: string;
    extrasTotalLabel: string;
    nightLabel: string;
    nightActiveTitle: string;
    nightInfoHint: string;
    totalLabel: string;
    circuitActiveBadge: string;
    circuitLoopTag: string;
    circuitStopsLabel: string;
    circuitResetBtn: string;
    addStopBtn: string;
    addStopPlaceholder: string;
    stopWaitNote: string;
    mapFallbackTitle: string;
    mapFallbackHint: string;
  };
  servicesSection: {
    eyebrow: string;
    title: string;
    lead: string;
    baseFrom: string;
    quoteThis: string;
  };
  routesSection: {
    eyebrow: string;
    title: string;
    lead: string;
    fixedFare: string;
    dynamicFare: string;
    loadInQuoter: string;
  };
  editorial: {
    eyebrow: string;
    title: string;
    lead: string;
    allCategories: string;
    allTags: string;
    readPage: string;
    backToList: string;
    emptyPages: string;
  };
  reviews: {
    eyebrow: string;
    title: string;
    lead: string;
    averageLabel: string;
    writeReviewCta: string;
    signInToReview: string;
    formTitle: string;
    authorLabel: string;
    bookingCodeLabel: string;
    bookingCodeHelp: string;
    categoryLabel: string;
    ratingLabel: string;
    commentLabel: string;
    commentHelp: string;
    submitReview: string;
    submitting: string;
    pendingNotice: string;
    yourPendingLabel: string;
    emptyApproved: string;
  };
  checkout: {
    title: string;
    stepPassenger: string;
    stepPayment: string;
    stepConfirmed: string;
    passengerName: string;
    passengerPhone: string;
    passengerPhoneHelp: string;
    passengersCount: string;
    flightNumber: string;
    flightNumberHelp: string;
    notesLabel: string;
    continueToPay: string;
    backBtn: string;
    methodCard: string;
    methodMp: string;
    methodCash: string;
    cardNumber: string;
    cardNumberHelp: string;
    cardHolder: string;
    cardExpiry: string;
    cardCvv: string;
    cardDni: string;
    installmentsLabel: string;
    installment1: string;
    installment3: string;
    mpInstruction: string;
    mpReference: string;
    cashInstruction: string;
    signInRequiredHint: string;
    confirmAndPay: string;
    processing: string;
    confirmedTitle: string;
    bookingCodeTitle: string;
    paymentRefTitle: string;
    viewMyTrips: string;
    copyWhatsapp: string;
    copied: string;
    closeBtn: string;
  };
  trips: {
    title: string;
    subtitle: string;
    signInPrompt: string;
    filterAll: string;
    filterActive: string;
    filterCompleted: string;
    filterCancelled: string;
    emptyTrips: string;
    cancelTrip: string;
    repeatTrip: string;
    statusConfirmed: string;
    statusInProgress: string;
    statusCompleted: string;
    statusCancelled: string;
    paidLabel: string;
    pendingCashLabel: string;
  };
  admin: {
    title: string;
    backToSite: string;
    restrictedTitle: string;
    restrictedBody: string;
    seedBtn: string;
    seeding: string;
    tabs: {
      brand: string;
      media: string;
      cms: string;
      services: string;
      routes: string;
      bookings: string;
      reviews: string;
      users: string;
    };
    save: string;
    saving: string;
    saved: string;
    create: string;
    edit: string;
    delete: string;
    cancel: string;
    confirmDelete: string;
  };
  common: {
    categoryUrban: string;
    categoryAirport: string;
    categoryExcursion: string;
    loading: string;
    errorGeneric: string;
  };
}

export const DICTIONARIES: Record<LangCode, UiDictionary> = {
  es: {
    nav: {
      services: 'Servicios',
      quoter: 'Cotizar',
      editorial: 'Contenidos',
      reviews: 'Opiniones',
      myTrips: 'Mis Viajes',
      admin: 'Admin',
      bookNow: 'Reservar viaje',
      signIn: 'Ingresar',
      signOut: 'Salir',
    },
    hero: {
      quickRoutesLabel: 'Accesos rápidos en Bariloche',
      verifiedMetric1: '24 hs · Cobertura local y Aeropuerto BRC',
      verifiedMetric2: '100% · Tarifa calculada antes de confirmar',
      verifiedMetric3: '3 medios · Tarjeta, Mercado Pago y Efectivo',
    },
    quoter: {
      sectionTitle: 'Cotizador en tiempo real sobre el mapa de Bariloche',
      sectionLead:
        'Ingresá partida y destino o tocá una referencia local para calcular distancia vial real y tarifas por vehículo.',
      tabUrban: 'Viaje urbano',
      tabAirport: 'Aeropuerto BRC',
      tabExcursion: 'Excursión y Catedral',
      originLabel: 'Punto de partida',
      originHelp:
        'Escribí una calle, hotel o cabaña en Bariloche y elegí una sugerencia de Google Maps, o seleccioná un punto rápido.',
      originPlaceholder: 'Ej. Centro Cívico o Av. Bustillo Km 8',
      destinationLabel: 'Destino',
      destinationHelp:
        'Ingresá el lugar de llegada para calcular el recorrido real por ruta y la tarifa exacta en pesos argentinos.',
      destinationPlaceholder: 'Ej. Aeropuerto BRC o Base Cerro Catedral',
      swapTooltip: 'Intercambiar origen y destino',
      whenLabel: 'Horario de retiro',
      whenNow: 'Lo antes posible',
      whenSchedule: 'Programar fecha y hora',
      extrasLabel: 'Opcionales del viaje',
      extrasHelp:
        'Sumá equipamiento especial o espera programada; el adicional se detalla por separado en tu tarifa final.',
      extraSki: 'Porta-esquís / snowboard (+$4.500)',
      extraChildSeat: 'Silla infantil (+$3.000)',
      extraAirportWait: 'Espera en arribos BRC (+$3.800)',
      landmarksLabel: 'Destinos rápidos',
      calculatingRoute: 'Calculando ruta real en Bariloche...',
      routeSummary: 'Trayecto calculado',
      distanceUnit: 'km',
      durationUnit: 'min',
      estimatedNote: 'Cálculo por red vial de Bariloche',
      vehiclesTitle: 'Elegí tu vehículo',
      passengersCap: 'pasajeros',
      luggageCap: 'valijas',
      fixedPromoTag: 'Tarifa fija promocional',
      selectVehicleCta: 'Reservar este vehículo',
      baseLabel: 'Base',
      distanceLabel: 'Recorrido',
      extrasTotalLabel: 'Opcionales',
      nightLabel: 'Nocturno',
      nightActiveTitle: 'Tarifa nocturna aplicada',
      nightInfoHint: 'Franja nocturna configurada',
      totalLabel: 'Total estimado',
      circuitActiveBadge: 'Circuito multi-parada activo',
      circuitLoopTag: 'Vuelta circular al punto de inicio',
      circuitStopsLabel: 'Paradas del recorrido',
      circuitResetBtn: 'Cambiar a punto a punto',
      addStopBtn: 'Agregar parada intermedia',
      addStopPlaceholder: 'Ej. Cervecería Patagonia, Bahía López o mirador...',
      stopWaitNote: 'min de paradas panorámicas',
      mapFallbackTitle: 'Mapa vial de San Carlos de Bariloche',
      mapFallbackHint: 'Ruta estimada lista para cotizar y reservar.',
    },
    servicesSection: {
      eyebrow: 'Servicios y flota local',
      title: 'Un vehículo adecuado para cada camino de la cordillera',
      lead: 'Desde traslados urbanos ágiles hasta camionetas 4x4 listas para nieve y grupos hacia Cerro Catedral.',
      baseFrom: 'Tarifa base desde',
      quoteThis: 'Cotizar esta categoría',
    },
    routesSection: {
      eyebrow: 'Rutas emblemáticas',
      title: 'Recorridos frecuentes con salida directa',
      lead: 'Cargá cualquiera de estos trayectos en el mapa con un clic y revisá el valor al instante.',
      fixedFare: 'Tarifa fija',
      dynamicFare: 'Cotización por km',
      loadInQuoter: 'Cargar en cotizador',
    },
    editorial: {
      eyebrow: 'Información y guías',
      title: 'Conocé Fedetelleva y recorridos de Bariloche',
      lead: 'Páginas administradas por nuestro equipo local con consejos de viaje, habilitaciones e historia.',
      allCategories: 'Todas las categorías',
      allTags: 'Todos los tags',
      readPage: 'Leer página completa',
      backToList: 'Volver a las áreas',
      emptyPages: 'No hay páginas publicadas para el filtro seleccionado.',
    },
    reviews: {
      eyebrow: 'Experiencias reales',
      title: 'Opiniones de pasajeros verificados',
      lead: 'Cada comentario pasa por moderación antes de publicarse para asegurar reseñas genuinas de quienes viajaron con nosotros.',
      averageLabel: 'Calificación promedio',
      writeReviewCta: 'Escribir mi opinión',
      signInToReview: 'Ingresá con Google para escribir tu opinión',
      formTitle: 'Contanos cómo fue tu viaje',
      authorLabel: 'Tu nombre visible',
      bookingCodeLabel: 'Código de reserva (opcional)',
      bookingCodeHelp:
        'Si recordás tu código (ej. FTL-842KLP), podés incluirlo para agilizar la verificación de tu reseña.',
      categoryLabel: 'Tipo de servicio tomado',
      ratingLabel: 'Puntuación',
      commentLabel: 'Tu comentario',
      commentHelp:
        'Tu opinión quedará en estado pendiente hasta que el administrador la apruebe y publique en el sitio.',
      submitReview: 'Enviar opinión para revisión',
      submitting: 'Enviando...',
      pendingNotice:
        'Gracias por tu opinión. Quedó guardada en revisión y se publicará en cuanto el administrador la apruebe.',
      yourPendingLabel: 'Tu reseña está pendiente de aprobación',
      emptyApproved: 'Todavía no hay reseñas aprobadas. ¡Sé el primero en compartir tu experiencia!',
    },
    checkout: {
      title: 'Confirmar reserva y pago',
      stepPassenger: '1. Pasajero',
      stepPayment: '2. Pago seguro',
      stepConfirmed: '3. Comprobante',
      passengerName: 'Nombre y apellido',
      passengerPhone: 'Teléfono / WhatsApp',
      passengerPhoneHelp:
        'Usamos tu WhatsApp solo para coordinar la llegada del chofer y avisos de vuelo.',
      passengersCount: 'Cantidad de pasajeros',
      flightNumber: 'Número de vuelo (ej. AR 1672)',
      flightNumberHelp:
        'Opcional para traslados al Aeropuerto BRC: nos permite seguir demoras en tiempo real.',
      notesLabel: 'Notas para el chofer (opcional)',
      continueToPay: 'Continuar al pago',
      backBtn: 'Volver',
      methodCard: 'Tarjeta',
      methodMp: 'Mercado Pago',
      methodCash: 'Efectivo',
      cardNumber: 'Número de tarjeta',
      cardNumberHelp:
        'Validación segura en memoria: Fedetelleva nunca almacena el número completo ni el CVV en la base de datos.',
      cardHolder: 'Titular como figura en la tarjeta',
      cardExpiry: 'Vencimiento (MM/AA)',
      cardCvv: 'CVV',
      cardDni: 'DNI / Documento',
      installmentsLabel: 'Cuotas',
      installment1: '1 pago sin interés',
      installment3: '3 cuotas fijas',
      mpInstruction:
        'Aprobá tu pago instantáneo con tu cuenta o saldo de Mercado Pago. Emitimos comprobante inmediato al confirmar.',
      mpReference: 'Referencia de operación Mercado Pago',
      cashInstruction:
        'Tu reserva queda confirmada con la tarifa bloqueada en pesos argentinos para abonar directamente al chofer al finalizar.',
      signInRequiredHint: 'Al confirmar iniciaremos sesión con tu cuenta de Google para guardar el viaje en Mis Viajes.',
      confirmAndPay: 'Confirmar y finalizar reserva',
      processing: 'Procesando reserva...',
      confirmedTitle: 'Reserva confirmada en Bariloche',
      bookingCodeTitle: 'Código de reserva',
      paymentRefTitle: 'Comprobante de pago',
      viewMyTrips: 'Abrir Mis Viajes',
      copyWhatsapp: 'Copiar resumen para WhatsApp',
      copied: 'Resumen copiado',
      closeBtn: 'Cerrar',
    },
    trips: {
      title: 'Mis Viajes',
      subtitle: 'Historial persistente de reservas vinculadas a tu cuenta.',
      signInPrompt: 'Iniciá sesión con Google para consultar tus reservas, comprobantes y estados.',
      filterAll: 'Todos',
      filterActive: 'Activos',
      filterCompleted: 'Completados',
      filterCancelled: 'Cancelados',
      emptyTrips: 'Aún no tenés viajes registrados en esta categoría.',
      cancelTrip: 'Cancelar reserva',
      repeatTrip: 'Repetir trayecto',
      statusConfirmed: 'Confirmado',
      statusInProgress: 'En camino',
      statusCompleted: 'Completado',
      statusCancelled: 'Cancelado',
      paidLabel: 'Pagado',
      pendingCashLabel: 'Efectivo al chofer',
    },
    admin: {
      title: 'Panel de Administración',
      backToSite: 'Ver sitio público',
      restrictedTitle: 'Acceso restringido a administradores',
      restrictedBody:
        'Esta área controla colores, contenidos, mediateca, tarifas y moderación de Fedetelleva. Iniciá sesión con una cuenta autorizada.',
      seedBtn: 'Inicializar datos base en Firestore',
      seeding: 'Inicializando...',
      tabs: {
        brand: 'Marca, Colores y SEO',
        media: 'Mediateca WebP',
        cms: 'Áreas y Páginas',
        services: 'Servicios y Flota',
        routes: 'Rutas',
        bookings: 'Reservas',
        reviews: 'Comentarios',
        users: 'Usuarios y Roles',
      },
      save: 'Guardar cambios',
      saving: 'Guardando...',
      saved: 'Guardado',
      create: 'Crear nuevo',
      edit: 'Editar',
      delete: 'Eliminar',
      cancel: 'Cancelar',
      confirmDelete: '¿Confirmás la eliminación permanente de este registro?',
    },
    common: {
      categoryUrban: 'Urbano',
      categoryAirport: 'Aeropuerto BRC',
      categoryExcursion: 'Excursión',
      loading: 'Cargando...',
      errorGeneric: 'Ocurrió un error al procesar la solicitud.',
    },
  },
  pt: {
    nav: {
      services: 'Serviços',
      quoter: 'Calcular',
      editorial: 'Conteúdos',
      reviews: 'Avaliações',
      myTrips: 'Minhas Viagens',
      admin: 'Admin',
      bookNow: 'Reservar viagem',
      signIn: 'Entrar',
      signOut: 'Sair',
    },
    hero: {
      quickRoutesLabel: 'Rotas rápidas em Bariloche',
      verifiedMetric1: '24h · Cobertura local e Aeroporto BRC',
      verifiedMetric2: '100% · Tarifa calculada antes de confirmar',
      verifiedMetric3: '3 meios · Cartão, Mercado Pago e Dinheiro',
    },
    quoter: {
      sectionTitle: 'Cotação em tempo real no mapa de Bariloche',
      sectionLead:
        'Informe partida e destino ou toque em um ponto turístico para calcular distância real e tarifas por veículo.',
      tabUrban: 'Viagem urbana',
      tabAirport: 'Aeroporto BRC',
      tabExcursion: 'Passeios e Catedral',
      originLabel: 'Local de partida',
      originHelp:
        'Digite uma rua, hotel ou cabana em Bariloche e escolha uma sugestão do Google Maps ou um ponto rápido.',
      originPlaceholder: 'Ex. Centro Cívico ou Av. Bustillo Km 8',
      destinationLabel: 'Destino',
      destinationHelp:
        'Informe o destino para calcular o trajeto rodoviário real e o valor exato em pesos argentinos.',
      destinationPlaceholder: 'Ex. Aeroporto BRC ou Base Cerro Catedral',
      swapTooltip: 'Inverter origem e destino',
      whenLabel: 'Horário de embarque',
      whenNow: 'O mais rápido possível',
      whenSchedule: 'Agendar data e hora',
      extrasLabel: 'Adicionais da viagem',
      extrasHelp:
        'Adicione suporte para esqui ou espera no aeroporto; o valor aparece detalhado no resumo.',
      extraSki: 'Suporte esqui / snowboard (+$4.500)',
      extraChildSeat: 'Cadeirinha infantil (+$3.000)',
      extraAirportWait: 'Espera no desembarque BRC (+$3.800)',
      landmarksLabel: 'Pontos rápidos',
      calculatingRoute: 'Calculando rota real em Bariloche...',
      routeSummary: 'Trajeto calculado',
      distanceUnit: 'km',
      durationUnit: 'min',
      estimatedNote: 'Cálculo pela malha viária de Bariloche',
      vehiclesTitle: 'Escolha seu veículo',
      passengersCap: 'passageiros',
      luggageCap: 'malas',
      fixedPromoTag: 'Tarifa fixa promocional',
      selectVehicleCta: 'Reservar este veículo',
      baseLabel: 'Base',
      distanceLabel: 'Trajeto',
      extrasTotalLabel: 'Extras',
      nightLabel: 'Noturno',
      nightActiveTitle: 'Tarifa noturna aplicada',
      nightInfoHint: 'Horário noturno configurado',
      totalLabel: 'Total estimado',
      circuitActiveBadge: 'Circuito com paradas ativo',
      circuitLoopTag: 'Roteiro circular com retorno ao início',
      circuitStopsLabel: 'Paradas do roteiro',
      circuitResetBtn: 'Mudar para ponto a ponto',
      addStopBtn: 'Adicionar parada intermediária',
      addStopPlaceholder: 'Ex. Cervejaria Patagonia, Bahía López ou mirante...',
      stopWaitNote: 'min de paradas panorâmicas',
      mapFallbackTitle: 'Mapa rodoviário de San Carlos de Bariloche',
      mapFallbackHint: 'Rota estimada pronta para reserva.',
    },
    servicesSection: {
      eyebrow: 'Serviços e frota local',
      title: 'O veículo ideal para cada estrada da Patagônia',
      lead: 'De viagens urbanas rápidas a SUVs 4x4 preparadas para neve e vans turísticas para o Cerro Catedral.',
      baseFrom: 'Tarifa base a partir de',
      quoteThis: 'Cotar esta categoria',
    },
    routesSection: {
      eyebrow: 'Rotas clássicas',
      title: 'Trajetos frequentes com saída direta',
      lead: 'Carregue qualquer rota no mapa com um clique e veja o valor na hora.',
      fixedFare: 'Tarifa fixa',
      dynamicFare: 'Cotação por km',
      loadInQuoter: 'Carregar no mapa',
    },
    editorial: {
      eyebrow: 'Guias e história',
      title: 'Conheça a Fedetelleva e dicas de Bariloche',
      lead: 'Páginas gerenciadas pela nossa equipe local com guias de viagem, frota e história.',
      allCategories: 'Todas as categorias',
      allTags: 'Todas as tags',
      readPage: 'Ler página completa',
      backToList: 'Voltar às áreas',
      emptyPages: 'Nenhuma página publicada para o filtro selecionado.',
    },
    reviews: {
      eyebrow: 'Experiências reais',
      title: 'Avaliações de passageiros verificados',
      lead: 'Cada comentário passa por moderação antes de ser publicado no site.',
      averageLabel: 'Nota média',
      writeReviewCta: 'Escrever avaliação',
      signInToReview: 'Entre com Google para enviar sua avaliação',
      formTitle: 'Conte como foi sua viagem',
      authorLabel: 'Seu nome exibido',
      bookingCodeLabel: 'Código da reserva (opcional)',
      bookingCodeHelp: 'Informe seu código (ex. FTL-842KLP) para agilizar a validação.',
      categoryLabel: 'Serviço utilizado',
      ratingLabel: 'Nota',
      commentLabel: 'Seu comentário',
      commentHelp: 'Sua avaliação fica pendente até a aprovação do administrador.',
      submitReview: 'Enviar para aprovação',
      submitting: 'Enviando...',
      pendingNotice: 'Obrigado! Sua avaliação foi enviada e será publicada após revisão do administrador.',
      yourPendingLabel: 'Sua avaliação aguarda aprovação',
      emptyApproved: 'Ainda não há avaliações aprovadas. Compartilhe sua experiência!',
    },
    checkout: {
      title: 'Confirmar reserva e pagamento',
      stepPassenger: '1. Passageiro',
      stepPayment: '2. Pagamento',
      stepConfirmed: '3. Comprovante',
      passengerName: 'Nome completo',
      passengerPhone: 'Telefone / WhatsApp',
      passengerPhoneHelp: 'Usamos seu WhatsApp apenas para coordenar o motorista e o voo.',
      passengersCount: 'Número de passageiros',
      flightNumber: 'Número do voo (ex. AR 1672)',
      flightNumberHelp: 'Opcional para transfers no Aeroporto BRC para monitorar atrasos.',
      notesLabel: 'Observações para o motorista (opcional)',
      continueToPay: 'Ir para o pagamento',
      backBtn: 'Voltar',
      methodCard: 'Cartão',
      methodMp: 'Mercado Pago',
      methodCash: 'Dinheiro',
      cardNumber: 'Número do cartão',
      cardNumberHelp:
        'Validação segura em memória: nunca armazenamos o número completo ou CVV no banco de dados.',
      cardHolder: 'Nome impresso no cartão',
      cardExpiry: 'Validade (MM/AA)',
      cardCvv: 'CVV',
      cardDni: 'Documento / CPF / Passaporte',
      installmentsLabel: 'Parcelas',
      installment1: '1x sem juros',
      installment3: '3x fixas',
      mpInstruction: 'Confirme com sua conta Mercado Pago e receba comprovante imediato.',
      mpReference: 'Referência Mercado Pago',
      cashInstruction: 'Sua reserva é confirmada com tarifa garantida para pagar ao motorista.',
      signInRequiredHint: 'Ao confirmar, faremos login com Google para salvar em Minhas Viagens.',
      confirmAndPay: 'Confirmar reserva',
      processing: 'Processando...',
      confirmedTitle: 'Reserva confirmada em Bariloche',
      bookingCodeTitle: 'Código da reserva',
      paymentRefTitle: 'Comprovante',
      viewMyTrips: 'Ver Minhas Viagens',
      copyWhatsapp: 'Copiar resumo WhatsApp',
      copied: 'Copiado',
      closeBtn: 'Fechar',
    },
    trips: {
      title: 'Minhas Viagens',
      subtitle: 'Histórico persistente de reservas vinculadas à sua conta.',
      signInPrompt: 'Entre com Google para acompanhar suas reservas e comprovantes.',
      filterAll: 'Todas',
      filterActive: 'Ativas',
      filterCompleted: 'Concluídas',
      filterCancelled: 'Canceladas',
      emptyTrips: 'Você ainda não possui viagens nesta categoria.',
      cancelTrip: 'Cancelar reserva',
      repeatTrip: 'Repetir rota',
      statusConfirmed: 'Confirmada',
      statusInProgress: 'A caminho',
      statusCompleted: 'Concluída',
      statusCancelled: 'Cancelada',
      paidLabel: 'Pago',
      pendingCashLabel: 'Dinheiro ao motorista',
    },
    admin: {
      title: 'Painel Administrativo',
      backToSite: 'Ver site público',
      restrictedTitle: 'Acesso restrito a administradores',
      restrictedBody: 'Entre com uma conta administradora autorizada para gerenciar o site.',
      seedBtn: 'Inicializar dados padrão no Firestore',
      seeding: 'Inicializando...',
      tabs: {
        brand: 'Marca, Cores e SEO',
        media: 'Biblioteca WebP',
        cms: 'Áreas e Páginas',
        services: 'Serviços e Frota',
        routes: 'Rotas',
        bookings: 'Reservas',
        reviews: 'Avaliações',
        users: 'Usuários e Perfis',
      },
      save: 'Salvar alterações',
      saving: 'Salvando...',
      saved: 'Salvo',
      create: 'Criar novo',
      edit: 'Editar',
      delete: 'Excluir',
      cancel: 'Cancelar',
      confirmDelete: 'Confirma a exclusão permanente deste registro?',
    },
    common: {
      categoryUrban: 'Urbano',
      categoryAirport: 'Aeroporto BRC',
      categoryExcursion: 'Passeio',
      loading: 'Carregando...',
      errorGeneric: 'Não foi possível concluir a solicitação.',
    },
  },
  en: {
    nav: {
      services: 'Services',
      quoter: 'Estimate',
      editorial: 'Guides',
      reviews: 'Reviews',
      myTrips: 'My Trips',
      admin: 'Admin',
      bookNow: 'Book a ride',
      signIn: 'Sign in',
      signOut: 'Sign out',
    },
    hero: {
      quickRoutesLabel: 'Quick Bariloche routes',
      verifiedMetric1: '24/7 · Local coverage & BRC Airport',
      verifiedMetric2: '100% · Upfront fare before pickup',
      verifiedMetric3: '3 options · Card, Mercado Pago & Cash',
    },
    quoter: {
      sectionTitle: 'Live fare estimator on the Bariloche map',
      sectionLead:
        'Enter pickup and destination or tap a local landmark to calculate real road distance and vehicle fares.',
      tabUrban: 'Urban ride',
      tabAirport: 'BRC Airport',
      tabExcursion: 'Excursions & Catedral',
      originLabel: 'Pickup location',
      originHelp:
        'Type any street, hotel, or cabin in Bariloche and pick a Google Maps suggestion, or tap a quick landmark.',
      originPlaceholder: 'e.g. Civic Center or Bustillo Ave Km 8',
      destinationLabel: 'Destination',
      destinationHelp:
        'Choose your drop-off point to compute the real road route and exact ARS fare.',
      destinationPlaceholder: 'e.g. BRC Airport or Cerro Catedral Base',
      swapTooltip: 'Swap pickup and destination',
      whenLabel: 'Pickup time',
      whenNow: 'As soon as possible',
      whenSchedule: 'Schedule date & time',
      extrasLabel: 'Trip extras',
      extrasHelp:
        'Add ski racks, child seats, or airport meet-and-greet; fees are itemized clearly.',
      extraSki: 'Ski / snowboard rack (+$4,500)',
      extraChildSeat: 'Child seat (+$3,000)',
      extraAirportWait: 'BRC arrivals wait (+$3,800)',
      landmarksLabel: 'Quick landmarks',
      calculatingRoute: 'Calculating live Bariloche road route...',
      routeSummary: 'Calculated route',
      distanceUnit: 'km',
      durationUnit: 'min',
      estimatedNote: 'Computed via Bariloche road network',
      vehiclesTitle: 'Select your vehicle',
      passengersCap: 'passengers',
      luggageCap: 'bags',
      fixedPromoTag: 'Flat promotional fare',
      selectVehicleCta: 'Book this vehicle',
      baseLabel: 'Base',
      distanceLabel: 'Route',
      extrasTotalLabel: 'Extras',
      nightLabel: 'Night',
      nightActiveTitle: 'Night tariff applied',
      nightInfoHint: 'Configured night window',
      totalLabel: 'Estimated total',
      circuitActiveBadge: 'Multi-stop circuit active',
      circuitLoopTag: 'Circular loop returning to start',
      circuitStopsLabel: 'Circuit stops',
      circuitResetBtn: 'Switch to point-to-point',
      addStopBtn: 'Add intermediate stop',
      addStopPlaceholder: 'e.g. Patagonia Brewery, Bahia Lopez, viewpoint...',
      stopWaitNote: 'min scenic stop time',
      mapFallbackTitle: 'San Carlos de Bariloche road map',
      mapFallbackHint: 'Estimated route ready to quote and book.',
    },
    servicesSection: {
      eyebrow: 'Local fleet & services',
      title: 'The right vehicle for every Patagonian road',
      lead: 'From agile downtown sedans to winter-ready 4x4 SUVs and touring vans for Cerro Catedral.',
      baseFrom: 'Base fare from',
      quoteThis: 'Estimate this category',
    },
    routesSection: {
      eyebrow: 'Featured routes',
      title: 'Popular routes with instant booking',
      lead: 'Load any route into the live map estimator with a single click.',
      fixedFare: 'Flat rate',
      dynamicFare: 'Distance fare',
      loadInQuoter: 'Load in estimator',
    },
    editorial: {
      eyebrow: 'Stories & local guides',
      title: 'About Fedetelleva & Bariloche travel guides',
      lead: 'Curated sections and ordered pages managed by our local Bariloche team.',
      allCategories: 'All categories',
      allTags: 'All tags',
      readPage: 'Read full page',
      backToList: 'Back to sections',
      emptyPages: 'No published pages match the selected filter.',
    },
    reviews: {
      eyebrow: 'Verified passengers',
      title: 'Passenger reviews & ratings',
      lead: 'Every submission is reviewed by an administrator before appearing publicly.',
      averageLabel: 'Average rating',
      writeReviewCta: 'Write a review',
      signInToReview: 'Sign in with Google to leave a review',
      formTitle: 'Share your ride experience',
      authorLabel: 'Display name',
      bookingCodeLabel: 'Booking code (optional)',
      bookingCodeHelp: 'Include your booking code (e.g. FTL-842KLP) to speed up verification.',
      categoryLabel: 'Service taken',
      ratingLabel: 'Rating',
      commentLabel: 'Your review',
      commentHelp: 'Reviews stay pending until approved for publication by the site admin.',
      submitReview: 'Submit for approval',
      submitting: 'Submitting...',
      pendingNotice: 'Thank you! Your review is pending administrator approval before publication.',
      yourPendingLabel: 'Your review is awaiting approval',
      emptyApproved: 'No approved reviews yet. Be the first to share your experience!',
    },
    checkout: {
      title: 'Confirm booking & payment',
      stepPassenger: '1. Passenger',
      stepPayment: '2. Secure payment',
      stepConfirmed: '3. Receipt',
      passengerName: 'Full name',
      passengerPhone: 'Phone / WhatsApp',
      passengerPhoneHelp: 'Used strictly to coordinate driver arrival and flight updates.',
      passengersCount: 'Passengers',
      flightNumber: 'Flight number (e.g. AR 1672)',
      flightNumberHelp: 'Optional for BRC Airport pickups so we can track flight delays live.',
      notesLabel: 'Notes for driver (optional)',
      continueToPay: 'Continue to payment',
      backBtn: 'Back',
      methodCard: 'Card',
      methodMp: 'Mercado Pago',
      methodCash: 'Cash',
      cardNumber: 'Card number',
      cardNumberHelp:
        'Validated strictly in memory: full card numbers and CVV are never stored in Firestore.',
      cardHolder: 'Cardholder name',
      cardExpiry: 'Expiry (MM/YY)',
      cardCvv: 'CVV',
      cardDni: 'ID / Passport',
      installmentsLabel: 'Installments',
      installment1: '1 interest-free payment',
      installment3: '3 fixed installments',
      mpInstruction: 'Confirm instantly with Mercado Pago and get an immediate receipt.',
      mpReference: 'Mercado Pago reference',
      cashInstruction: 'Your booking is confirmed with locked ARS fare payable directly to the driver.',
      signInRequiredHint: 'Confirming will prompt Google Sign-In so we save this ride in My Trips.',
      confirmAndPay: 'Confirm & complete booking',
      processing: 'Processing booking...',
      confirmedTitle: 'Booking confirmed in Bariloche',
      bookingCodeTitle: 'Booking code',
      paymentRefTitle: 'Payment reference',
      viewMyTrips: 'Open My Trips',
      copyWhatsapp: 'Copy WhatsApp summary',
      copied: 'Copied',
      closeBtn: 'Close',
    },
    trips: {
      title: 'My Trips',
      subtitle: 'Persistent booking history tied to your Google account.',
      signInPrompt: 'Sign in with Google to view your bookings, receipts, and ride status.',
      filterAll: 'All',
      filterActive: 'Active',
      filterCompleted: 'Completed',
      filterCancelled: 'Cancelled',
      emptyTrips: 'You have no bookings in this filter yet.',
      cancelTrip: 'Cancel booking',
      repeatTrip: 'Repeat route',
      statusConfirmed: 'Confirmed',
      statusInProgress: 'On the way',
      statusCompleted: 'Completed',
      statusCancelled: 'Cancelled',
      paidLabel: 'Paid',
      pendingCashLabel: 'Cash to driver',
    },
    admin: {
      title: 'Admin Console',
      backToSite: 'View public site',
      restrictedTitle: 'Administrator access required',
      restrictedBody: 'Sign in with an authorized admin account to manage colors, media, CMS, and bookings.',
      seedBtn: 'Seed default Bariloche data to Firestore',
      seeding: 'Seeding...',
      tabs: {
        brand: 'Brand, Colors & SEO',
        media: 'WebP Media Library',
        cms: 'Areas & Pages',
        services: 'Services & Fleet',
        routes: 'Routes',
        bookings: 'Bookings',
        reviews: 'Reviews',
        users: 'Users & Roles',
      },
      save: 'Save changes',
      saving: 'Saving...',
      saved: 'Saved',
      create: 'Create new',
      edit: 'Edit',
      delete: 'Delete',
      cancel: 'Cancel',
      confirmDelete: 'Permanently delete this item?',
    },
    common: {
      categoryUrban: 'Urban',
      categoryAirport: 'BRC Airport',
      categoryExcursion: 'Excursion',
      loading: 'Loading...',
      errorGeneric: 'Unable to complete the request.',
    },
  },
};
