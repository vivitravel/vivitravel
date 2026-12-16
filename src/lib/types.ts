export type Destination = {
  id: string;
  name: string;
  province: string;
  slug: string;
  photo_url: string | null;
  featured: boolean;
  sort_order: number;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  sort_order: number;
};

export type Tag = { id: string; name: string; slug: string };

export type PriceUnit = "night" | "person" | "trip" | "day" | "other";

export type ListingCardData = {
  id: string;
  slug: string;
  title: string;
  locality: string;
  province: string;
  price_from: number | null;
  price_unit: PriceUnit | null;
  featured: boolean;
  is_editorial: boolean;
  category: { name: string; slug: string } | null;
  destination: { name: string; slug: string } | null;
  cover: string | null;
};

export type ListingDetail = ListingCardData & {
  description: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  provider: {
    business_name: string;
    whatsapp: string | null;
    instagram: string | null;
    facebook: string | null;
    website: string | null;
    email: string | null;
    phone: string | null;
  } | null;
  video_url: string | null;
  extra_video_urls: string[];
  official_url: string | null;
  hours: string | null;
  how_to_get_there: string | null;
  media: { storage_path: string; alt_text: string | null }[];
  attributes: { label: string; value: unknown; icon: string | null }[];
};

export type Plan = {
  id: string;
  name: string;
  reference_price_ars: number;
  billing_period: string | null;
  max_listings: number;
  max_photos_per_listing: number;
  max_videos_per_listing: number;
  includes_featured: boolean;
  includes_advisory: boolean;
  includes_social: boolean;
  is_free: boolean;
  trial_days: number | null;
  sort_order: number;
};

export type AttributeDef = {
  id: string;
  key: string;
  label: string;
  type: "select" | "multiselect" | "number" | "text" | "boolean";
  options: string[] | null;
  sort_order: number;
};

export type SearchFilters = {
  q?: string;
  destino?: string;
  provincia?: string;
  localidad?: string;
  categoria?: string;
  tema?: string;
  min?: number;
  max?: number;
  orden?: "recomendados" | "precio_asc" | "precio_desc";
  attrs?: Record<string, string | string[]>;
  /** Datos de tipo número: valor mínimo pedido (ej.: capacidad desde 4). */
  attrMin?: Record<string, number>;
};

// Textos de la web que se pueden cambiar desde Admin → Sitio (claves de site_settings).
// Si la clave está vacía o no existe, se muestra el texto de acá.
export const SITE_TEXT_DEFAULTS = {
  hero_title: "Descubrí. Explorá. Viví.",
  hero_subtitle:
    "Todos los destinos, en un solo lugar. Encontrá propuestas de toda la Argentina y contactá directo con los prestadores.",
  home_destinations_title: "Destinos destacados",
  home_destinations_subtitle: "Lugares increíbles para tu próxima aventura.",
  home_themes_title: "Experiencias para cada viajero",
  home_themes_subtitle: "Elegí cómo querés vivir tu viaje.",
  home_recommended_title: "Propuestas recomendadas",
  // El salto de línea solo se respeta en pantallas anchas.
  publicar_title: "Publicá tu negocio\nen Vivitravels",
  publicar_subtitle:
    "Llegá a miles de viajeros que planifican su próximo destino en Argentina. Sin intermediarios: el contacto es directo con vos.",
  publicar_benefits_title: "¿Por qué publicar en Vivitravels?",
  publicar_benefit_1: "Tu negocio visible en todo el país",
  publicar_benefit_2: "Ficha completa con fotos, mapa y contacto directo",
  publicar_benefit_3: "Estadísticas de vistas, clics y guardados",
  publicar_benefit_4: "Recibís consultas directo por WhatsApp o mail",
  publicar_plans_title: "Elegí tu plan",
  publicar_plans_subtitle: "Precios mensuales. Empezá gratis, sin tarjeta.",
  publicar_cta_title: "¿Tenés dudas?",
  publicar_cta_text: "Podés empezar gratis hoy mismo. No hace falta tarjeta de crédito.",
  planes_title: "Publicá tu negocio en Vivitravels",
  planes_subtitle: "Llegá a viajeros de toda la Argentina. Elegí el plan que se adapta a tu negocio.",
  planes_fine_print: "Los precios son de referencia en ARS.",
  footer_tagline: "El turismo nos une. Descubrí, explorá y viví.",
  footer_motto: "DESTINOS · EXPERIENCIAS · PERSONAS · NEGOCIOS",
};

export type SiteTextKey = keyof typeof SITE_TEXT_DEFAULTS;
