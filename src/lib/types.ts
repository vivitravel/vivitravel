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
};
