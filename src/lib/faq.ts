// Preguntas frecuentes. Las respuestas son cortas y directas; solo dicen lo que el sitio hace hoy.
// Los precios no se escriben acá: salen de la base de datos y se ven en /planes.
export type FaqItem = { q: string; a: string };

export const TRAVELER_FAQ: FaqItem[] = [
  {
    q: "¿Qué es Vivitravels?",
    a: "Es una plataforma para descubrir destinos de toda la Argentina y encontrar alojamientos, actividades, experiencias, gastronomía y servicios turísticos en un solo lugar.",
  },
  {
    q: "¿Tiene costo para los viajeros?",
    a: "No. Buscar propuestas y contactar a los prestadores no tiene costo para los viajeros. Los que pagan un plan son los prestadores que publican su negocio.",
  },
  {
    q: "¿Puedo reservar desde el sitio?",
    a: "No. Vivitravels no gestiona reservas ni cobra pagos entre viajeros y prestadores. Cada ficha tiene los datos de contacto para que consultes y acuerdes todo directamente con el prestador.",
  },
  {
    q: "¿Cómo contacto a un prestador?",
    a: "Entrá a la ficha de la propuesta que te interesa y escribile directo por WhatsApp, mail, teléfono o redes, según los datos que haya cargado cada prestador. Sin intermediarios.",
  },
  {
    q: "¿Cómo encuentro lo que busco?",
    a: "Podés buscar por destino, por categoría (alojamientos, actividades y experiencias, gastronomía, servicios, camping) o por tema, y ordenar los resultados. También podés explorar la sección de destinos.",
  },
  {
    q: "¿Quién publica las propuestas?",
    a: "Las publican los propios prestadores turísticos y el equipo de Vivitravels. La primera publicación de cada prestador pasa por una revisión antes de aparecer en el sitio.",
  },
];

export const PROVIDER_FAQ: FaqItem[] = [
  {
    q: "¿Cómo publico mi negocio en Vivitravels?",
    a: "Creá tu cuenta de prestador, cargá la ficha de tu negocio con fotos y datos de contacto, y envíala para su revisión. Cuando se aprueba, se publica en el sitio.",
  },
  {
    q: "¿Cuánto cuesta publicar?",
    a: "Hay un plan gratuito y planes pagos con precios mensuales de referencia en pesos argentinos. Los valores actualizados y lo que incluye cada plan están en la página de planes.",
  },
  {
    q: "¿Cómo funciona el plan gratuito?",
    a: "Podés empezar gratis, sin tarjeta. El plan gratuito está activo durante un período de prueba (la duración está en la página de planes) y después se pausa, hasta que elijas un plan pago.",
  },
  {
    q: "¿En qué se diferencian los planes?",
    a: "Cambian la cantidad de publicaciones, de fotos y de videos por publicación y, según el plan, si incluyen asesoramiento, destacado en portada y difusión en redes.",
  },
  {
    q: "¿Cómo se paga un plan?",
    a: "Podés pagar online con Mercado Pago. Si preferís otro medio, como una transferencia, lo coordinás con el equipo de Vivitravels.",
  },
  {
    q: "¿Cómo me contactan los viajeros?",
    a: "Los viajeros te escriben directo desde tu ficha, por los medios de contacto que cargues (WhatsApp, mail, teléfono o redes). Vivitravels no interviene en la reserva ni en el pago, y desde tu portal de prestador podés ver estadísticas de vistas, clics y guardados.",
  },
];
