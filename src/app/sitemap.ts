import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // opts out of caching — regenera en cada request
  const db = createPublicClient();

  // PostgREST devuelve como mucho 1000 filas por pedido: se pide de a tandas hasta traer todo.
  // Si la base falla, se responde error (y no un mapa del sitio incompleto con 200).
  const listings: { slug: string; updated_at: string | null }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("listings")
      .select("slug, updated_at")
      .eq("status", "published")
      .order("updated_at", { ascending: false })
      .order("slug")
      .range(from, from + 999);
    if (error) throw new Error(`sitemap: ${error.message}`);
    listings.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  const { data: destinations, error: destError } = await db.from("destinations").select("slug").order("name");
  if (destError) throw new Error(`sitemap: ${destError.message}`);

  // Fecha de la última novedad pública: la usan el inicio, el buscador y el listado de destinos.
  const dates = listings
    .map((r) => (r.updated_at ? new Date(r.updated_at).getTime() : 0))
    .filter((t) => t > 0);
  const lastChange = dates.length ? new Date(Math.max(...dates)) : undefined;

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: lastChange, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/buscar`, lastModified: lastChange, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/destinos`, lastModified: lastChange, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/planes`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/publicar`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/terminos`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/privacidad`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/cookies`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const destinationRoutes: MetadataRoute.Sitemap = (destinations ?? []).map((d) => ({
    url: `${SITE_URL}/destinos/${d.slug}`,
    lastModified: lastChange,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const listingRoutes: MetadataRoute.Sitemap = (listings ?? []).map((l) => ({
    url: `${SITE_URL}/publicacion/${l.slug}`,
    lastModified: l.updated_at ? new Date(l.updated_at) : undefined,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...destinationRoutes, ...listingRoutes];
}
