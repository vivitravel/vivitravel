import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "./supabase/public";
import { SITE_TEXT_DEFAULTS } from "./types";
import type {
  AttributeDef,
  Category,
  Destination,
  ListingCardData,
  ListingDetail,
  Plan,
  SearchFilters,
  SiteTextKey,
  Tag,
} from "./types";

/* Lecturas públicas del catálogo. Usan el cliente anónimo: la seguridad la da RLS. */

const CARD_COLUMNS =
  "id, slug, title, locality, province, price_from, price_unit, featured, is_editorial";

type MediaRow = { storage_path: string; is_cover: boolean; sort_order: number };

function pickCover(media: MediaRow[] | null | undefined) {
  if (!media?.length) return null;
  const sorted = [...media].sort(
    (a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order,
  );
  return sorted[0].storage_path;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toCard(row: any): ListingCardData {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    locality: row.locality,
    province: row.province,
    price_from: row.price_from != null ? Number(row.price_from) : null,
    price_unit: row.price_unit ?? null,
    featured: row.featured,
    is_editorial: row.is_editorial ?? false,
    category: row.categories ?? null,
    destination: row.destinations ?? null,
    cover: pickCover(row.listing_media),
  };
}

export async function getDestinations(featuredOnly = false): Promise<Destination[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("destinations");
  const db = createPublicClient();
  let query = db.from("destinations").select("*").order("sort_order");
  if (featuredOnly) query = query.eq("featured", true);
  const { data } = await query;
  return (data ?? []) as Destination[];
}

export async function getDestinationBySlug(slug: string): Promise<Destination | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("destinations");
  const db = createPublicClient();
  const { data, error } = await db.from("destinations").select("*").eq("slug", slug).maybeSingle();
  if (error) throw new Error(`getDestinationBySlug: ${error.message}`);
  return (data as Destination) ?? null;
}

export type SiteSettings = Record<SiteTextKey, string> & {
  hero_image: string;
  contact_email: string;
  admin_notify_email: string;
  whatsapp_number: string;
  instagram_url: string;
  facebook_url: string;
  tiktok_url: string;
  youtube_url: string;
  legal_name: string;
  cuit: string;
  legal_address: string;
  legal_updated: string;
  afip_data_fiscal_url: string;
};

// Textos, contacto y datos legales editables desde el panel de administración ("Sitio").
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("minutes");
  cacheTag("site-settings");
  const db = createPublicClient();
  const { data } = await db.from("site_settings").select("key, value");
  const map = Object.fromEntries((data ?? []).map((r) => [r.key, typeof r.value === "string" ? r.value.trim() : ""]));
  const texts = Object.fromEntries(
    Object.entries(SITE_TEXT_DEFAULTS).map(([key, fallback]) => [key, map[key] || fallback]),
  ) as Record<SiteTextKey, string>;
  return {
    ...texts,
    hero_image: map.hero_image || "hero/portada.jpg",
    contact_email: map.contact_email || "",
    admin_notify_email: map.admin_notify_email || "",
    whatsapp_number: map.whatsapp_number || "",
    instagram_url: map.instagram_url || "",
    facebook_url: map.facebook_url || "",
    tiktok_url: map.tiktok_url || "",
    youtube_url: map.youtube_url || "",
    legal_name: map.legal_name || "",
    cuit: map.cuit || "",
    legal_address: map.legal_address || "",
    legal_updated: map.legal_updated || "",
    afip_data_fiscal_url: map.afip_data_fiscal_url || "",
  };
}

// Patrón para ilike que ignora tildes: "Río Negro" encuentra también "Rio Negro".
function accentPattern(value: string) {
  return value
    .replace(/[%_,()]/g, " ")
    .trim()
    .replace(/[aáàäeéèëiíìïoóòöuúùü]/gi, "_");
}

// Búsqueda por texto: separa en palabras y arma para cada una una expresión regular que
// ignora tildes ("rio" encuentra "Río", "cabana" encuentra "cabaña"). Acá no sirve
// accentPattern: en palabras cortas sus comodines coinciden con casi cualquier cosa.
// Solo quedan letras y números, así que lo que se escribe no puede alterar el filtro.
const ACCENT_GROUPS = ["aáàäâ", "eéèëê", "iíìïî", "oóòöô", "uúùüû", "nñ"];

function searchWords(value: string) {
  const words = value.slice(0, 80).normalize("NFC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.slice(0, 6).map((word) =>
    Array.from(word, (char) => {
      const group = ACCENT_GROUPS.find((g) => g.includes(char));
      return group ? `[${group}]` : char;
    }).join(""),
  );
}

const fold = (v: string) =>
  v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export type SearchLocations = { province: string; localities: string[] }[];

// Provincias y localidades para el buscador: salen de los destinos y de las publicaciones
// publicadas, así que se actualizan solas cuando se carga algo nuevo.
export async function getSearchLocations(): Promise<SearchLocations> {
  "use cache";
  cacheLife("minutes");
  const db = createPublicClient();
  const [{ data: dests }, { data: rows }] = await Promise.all([
    db.from("destinations").select("name, province"),
    db.from("listings").select("province, locality").eq("status", "published").limit(5000),
  ]);

  const provinces = new Map<string, { name: string; localities: Map<string, string> }>();
  const add = (province?: string | null, locality?: string | null) => {
    if (!province?.trim()) return;
    const pk = fold(province);
    if (!provinces.has(pk)) provinces.set(pk, { name: province.trim(), localities: new Map() });
    if (locality?.trim()) {
      const entry = provinces.get(pk)!;
      const lk = fold(locality);
      if (!entry.localities.has(lk)) entry.localities.set(lk, locality.trim());
    }
  };
  for (const d of dests ?? []) add(d.province, d.name);
  for (const r of rows ?? []) add(r.province, r.locality);

  const sort = (x: string, y: string) => x.localeCompare(y, "es");
  return [...provinces.values()]
    .map((p) => ({ province: p.name, localities: [...p.localities.values()].sort(sort) }))
    .sort((x, y) => sort(x.province, y.province));
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  const db = createPublicClient();
  const { data } = await db.from("categories").select("*").order("sort_order");
  return (data ?? []) as Category[];
}

export async function getCategoryAttributes(categorySlug: string): Promise<AttributeDef[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  const db = createPublicClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await db
    .from("attributes")
    .select("id, key, label, type, options, sort_order, categories!inner(slug)")
    .eq("categories.slug", categorySlug)
    .eq("filterable", true)
    .order("sort_order");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((a: any) => ({
    id: a.id,
    key: a.key,
    label: a.label,
    type: a.type as AttributeDef["type"],
    options: Array.isArray(a.options) ? a.options : null,
    sort_order: a.sort_order,
  }));
}

export async function getTags(): Promise<Tag[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("tags");
  const db = createPublicClient();
  const { data } = await db.from("tags").select("id, name, slug").order("sort_order");
  return (data ?? []) as Tag[];
}

export async function getFeaturedListings(limit = 8): Promise<ListingCardData[]> {
  "use cache";
  cacheLife("minutes");
  const db = createPublicClient();
  const { data } = await db
    .from("listings")
    .select(`${CARD_COLUMNS}, categories(name, slug), destinations(name, slug), listing_media(storage_path, is_cover, sort_order)`)
    .eq("status", "published")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map(toCard);
}

export const SEARCH_PAGE_SIZE = 24;

export async function searchListings(
  filters: SearchFilters,
  page = 1,
  perPage = SEARCH_PAGE_SIZE,
): Promise<{ items: ListingCardData[]; total: number }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("categories");
  const db = createPublicClient();

  const destJoin = filters.destino ? "destinations!inner(name, slug)" : "destinations(name, slug)";
  const catJoin = filters.categoria ? "categories!inner(name, slug)" : "categories(name, slug)";
  const tagJoin = filters.tema ? ", listing_tags!inner(tags!inner(slug))" : "";

  let query = db
    .from("listings")
    .select(
      `${CARD_COLUMNS}, ${catJoin}, ${destJoin}, listing_media(storage_path, is_cover, sort_order)${tagJoin}`,
      { count: "exact" },
    )
    .eq("status", "published");

  if (filters.destino) query = query.eq("destinations.slug", filters.destino);
  if (filters.provincia) query = query.ilike("province", accentPattern(filters.provincia));
  if (filters.localidad) {
    const pattern = accentPattern(filters.localidad);
    // La localidad puede ser un destino (ej. "Bariloche") o la localidad cargada en la publicación.
    let destQuery = db.from("destinations").select("id").ilike("name", pattern);
    if (filters.provincia) destQuery = destQuery.ilike("province", accentPattern(filters.provincia));
    const { data: destRows } = await destQuery;
    const destIds = (destRows ?? []).map((d) => d.id as string);
    const conditions = [`locality.ilike.%${pattern}%`, ...destIds.map((id) => `destination_id.eq.${id}`)];
    query = query.or(conditions.join(","));
  }
  if (filters.categoria) query = query.eq("categories.slug", filters.categoria);
  if (filters.tema) query = query.eq("listing_tags.tags.slug", filters.tema);
  // Cada palabra tiene que aparecer en el título, la descripción o la localidad.
  for (const word of searchWords(filters.q ?? "")) {
    query = query.or(["title", "description", "locality"].map((col) => `${col}.imatch."${word}"`).join(","));
  }
  if (filters.min !== undefined) query = query.gte("price_from", filters.min);
  if (filters.max !== undefined) query = query.lte("price_from", filters.max);

  // Cada dato filtrado deja solo las publicaciones cuyo valor guardado cumple la condición.
  const attrTests: [string, (value: unknown) => boolean][] = [];
  for (const [key, rawVal] of Object.entries(filters.attrs ?? {})) {
    const vals = (Array.isArray(rawVal) ? rawVal : [rawVal]).filter(Boolean);
    if (!vals.length) continue;
    attrTests.push([key, (v) => (Array.isArray(v) ? vals.some((val) => v.includes(val)) : vals.includes(String(v)))]);
  }
  for (const [key, min] of Object.entries(filters.attrMin ?? {})) {
    attrTests.push([key, (v) => Number(v) >= min]);
  }
  for (const [key, matches] of attrTests) {
    const { data: avRows } = await db
      .from("listing_attribute_values")
      .select("listing_id, value, attributes!inner(key)")
      .eq("attributes.key", key);

    if (!avRows) continue;

    const matchingIds = avRows.filter((row) => matches(row.value)).map((row) => row.listing_id as string);

    if (matchingIds.length === 0) return { items: [], total: 0 };
    query = query.in("id", matchingIds);
  }

  if (filters.orden === "precio_asc") query = query.order("price_from", { ascending: true });
  else if (filters.orden === "precio_desc") query = query.order("price_from", { ascending: false });
  else query = query.order("featured", { ascending: false }).order("created_at", { ascending: false });

  const from = (Math.max(1, page) - 1) * perPage;
  const { data, count } = await query.range(from, from + perPage - 1);
  return { items: (data ?? []).map(toCard), total: count ?? 0 };
}

export async function getListingBySlug(slug: string): Promise<ListingDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("categories");
  const db = createPublicClient();
  const { data, error } = await db
    .from("listings")
    .select(
      `${CARD_COLUMNS}, description, address, lat, lng, video_url, extra_video_urls, official_url, hours, how_to_get_there,
       categories(name, slug), destinations(name, slug),
       providers(business_name, whatsapp, instagram, facebook, website, email, phone),
       listing_media(storage_path, alt_text, is_cover, sort_order),
       listing_attribute_values(value, attributes(label, icon, sort_order))`,
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  // Un error de la base no es "no existe": se lanza para no guardar un 404 falso en la caché.
  if (error) throw new Error(`getListingBySlug: ${error.message}`);
  if (!data) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row: any = data;
  const media = [...(row.listing_media ?? [])].sort(
    (a: MediaRow, b: MediaRow) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order,
  );
  const attributes = [...(row.listing_attribute_values ?? [])]
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .sort((a: any, b: any) => (a.attributes?.sort_order ?? 0) - (b.attributes?.sort_order ?? 0))
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((v: any) => ({ label: v.attributes?.label ?? "", icon: v.attributes?.icon ?? null, value: v.value }));

  return {
    ...toCard(row),
    description: row.description,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    video_url: row.video_url ?? null,
    extra_video_urls: row.extra_video_urls ?? [],
    official_url: row.official_url ?? null,
    hours: row.hours ?? null,
    how_to_get_there: row.how_to_get_there ?? null,
    provider: row.providers ?? null,
    media: media.map((m: { storage_path: string; alt_text: string | null }) => ({
      storage_path: m.storage_path,
      alt_text: m.alt_text,
    })),
    attributes,
  };
}

export async function getPlans(): Promise<Plan[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("plans");

  const supabase = createPublicClient();
  const { data } = await supabase
    .from("plans")
    .select("id, name, reference_price_ars, billing_period, max_listings, max_photos_per_listing, max_videos_per_listing, includes_featured, includes_advisory, includes_social, is_free, trial_days, sort_order")
    .eq("active", true)
    .order("sort_order");

  return (data ?? []) as Plan[];
}
