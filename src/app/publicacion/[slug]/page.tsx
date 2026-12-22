import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { NoPhoto } from "@/components/NoPhoto";
import { ListingPageSkeleton } from "@/components/PageSkeleton";
import { Clock, Globe, Mail, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import { Facebook, Instagram } from "@/components/icons";
import { TrackedLink, ViewTracker } from "@/components/tracking";
import { MapboxMap } from "@/components/MapboxMap";
import { ListingGallery } from "@/components/ListingGallery";
import { externalUrl, formatPrice, mediaUrl, priceUnitLabel, videoEmbedUrl, whatsappLink } from "@/lib/format";
import { getListingBySlug } from "@/lib/data";
import { createPublicClient } from "@/lib/supabase/public";
import { getMyFavoriteIds } from "@/lib/user-data";
import { getMyTrips } from "@/lib/trip-data";
import { FavoriteButton } from "@/components/FavoriteButton";
import { AddToTripButton } from "@/components/AddToTripButton";
import { getCurrentUser } from "@/lib/auth";
import { DEFAULT_OG_IMAGES, SITE_URL } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";

type Props = PageProps<"/publicacion/[slug]">;

function cutWords(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const i = cut.lastIndexOf(" ");
  return (i > 0 ? cut.slice(0, i) : text.slice(0, max)).replace(/[\s,;:.\-]+$/, "");
}

function listingDescription(l: NonNullable<Awaited<ReturnType<typeof getListingBySlug>>>) {
  let desc = (l.description ?? "").replace(/\s+/g, " ").trim();
  if (desc.length < 90) {
    const extra = `${l.title} en ${l.locality}, ${l.province}.${l.category?.name ? ` ${l.category.name}.` : ""} Contactá directo con el prestador en Vivitravels.`;
    desc = desc ? `${/[.!?]$/.test(desc) ? desc : desc + "."} ${extra}` : extra;
  }
  return cutWords(desc, 160);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const l = await getListingBySlug(slug);
  if (!l) notFound();
  const cover = mediaUrl(l.cover);
  const desc = listingDescription(l);
  return {
    title: `${l.title} en ${l.locality}`,
    alternates: { canonical: `/publicacion/${slug}` },
    description: desc,
    openGraph: {
      title: `${l.title} — ${l.locality}, ${l.province}`,
      description: desc,
      url: `/publicacion/${slug}`,
      siteName: "Vivitravels",
      locale: "es_AR",
      type: "website",
      images: cover ? [{ url: cover, width: 1200, height: 630, alt: l.title }] : DEFAULT_OG_IMAGES,
    },
    twitter: {
      card: cover ? "summary_large_image" : "summary",
      title: l.title,
      description: desc,
      ...(cover ? { images: [cover] } : {}),
    },
  };
}

// Los slugs publicados se arman de antemano; los nuevos se generan en el primer pedido.
export async function generateStaticParams() {
  const { data } = await createPublicClient().from("listings").select("slug").eq("status", "published").limit(500);
  const slugs = (data ?? []).map((r) => ({ slug: r.slug as string }));
  return slugs.length ? slugs : [{ slug: "_" }];
}

export default async function PublicacionPage({ params }: Props) {
  // Se comprueba ANTES de empezar a enviar la página: así un enlace roto responde 404 de verdad
  // (y no un 200 con cartel de "no encontrado", que los buscadores toman como página válida).
  const { slug } = await params;
  if (!(await getListingBySlug(slug))) notFound();
  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

function renderValue(value: unknown) {
  if (value === true) return null;
  if (Array.isArray(value)) return value.join(", ");
  if (value === false || value === null || value === undefined || value === "") return undefined;
  return String(value);
}

async function Content({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [l, favoriteIds, trips, user] = await Promise.all([
    getListingBySlug(slug),
    getMyFavoriteIds(),
    getMyTrips(),
    getCurrentUser(),
  ]);
  if (!l) notFound();

  const unit = priceUnitLabel(l.price_unit);
  const p = l.provider;
  const btn = "btn btn-secondary w-full";
  const outline = "btn btn-ghost w-full";
  const mapsHref =
    l.lat != null && l.lng != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`
      : l.address
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.address}, ${l.locality}, ${l.province}`)}`
        : null;

  const videos = [l.video_url, ...l.extra_video_urls].filter((v): v is string => !!v && !!videoEmbedUrl(v));

  const cover = mediaUrl(l.cover);

  const listingType =
    l.category?.slug === "alojamientos" ? "LodgingBusiness"
    : l.category?.slug === "gastronomia" ? "FoodEstablishment"
    : l.category?.slug === "camping" ? "Campground"
    : "TouristAttraction";

  const jsonLd = [
    // Entidad principal: negocio / atracción
    {
      "@context": "https://schema.org",
      "@type": listingType,
      "@id": `${SITE_URL}/publicacion/${l.slug}#entity`,
      name: l.title,
      description: l.description ?? undefined,
      url: `${SITE_URL}/publicacion/${l.slug}`,
      image: cover ?? undefined,
      inLanguage: "es-AR",
      address: {
        "@type": "PostalAddress",
        streetAddress: l.address ?? undefined,
        addressLocality: l.locality,
        addressRegion: l.province,
        addressCountry: "AR",
      },
      ...(l.lat != null && l.lng != null
        ? { geo: { "@type": "GeoCoordinates", latitude: l.lat, longitude: l.lng } }
        : {}),
      ...(p?.whatsapp || p?.phone ? { telephone: p.whatsapp ?? p.phone ?? undefined } : {}),
      ...(p?.website ? { sameAs: [p.website] } : {}),
      ...(p?.instagram ? { sameAs: [`https://www.instagram.com/${p.instagram.replace(/^@/, "")}`] } : {}),
      ...(l.price_from != null
        ? {
            priceRange: `desde ARS ${l.price_from.toLocaleString("es-AR")}`,
            offers: {
              "@type": "Offer",
              priceCurrency: "ARS",
              price: l.price_from,
              availability: "https://schema.org/InStock",
            },
          }
        : {}),
      touristType: l.category?.name ?? undefined,
      ...(l.destination?.name
        ? { containedInPlace: { "@type": "TouristDestination", name: l.destination.name, address: { "@type": "PostalAddress", addressCountry: "AR" } } }
        : {}),
    },
    // BreadcrumbList
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Buscar", item: `${SITE_URL}/buscar` },
        ...(l.category ? [{ "@type": "ListItem", position: 3, name: l.category.name, item: `${SITE_URL}/buscar?categoria=${l.category.slug}` }] : []),
        { "@type": "ListItem", position: l.category ? 4 : 3, name: l.title, item: `${SITE_URL}/publicacion/${l.slug}` },
      ],
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <JsonLd data={jsonLd} />
      <ViewTracker listingId={l.id} />

      <nav aria-label="Ubicación" className="mb-4 text-sm text-muted">
        <Link href="/" className="hover:underline">Inicio</Link>
        {l.destination && (
          <>
            {" / "}
            <Link href={`/destinos/${l.destination.slug}`} className="hover:underline">{l.destination.name}</Link>
          </>
        )}
        {l.category && (
          <>
            {" / "}
            <Link href={`/buscar?categoria=${l.category.slug}`} className="hover:underline">{l.category.name}</Link>
          </>
        )}
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section aria-label="Fotos" className="anim-fade-up">
            {l.media.length ? (
              <ListingGallery
                photos={l.media.map((m) => ({ src: mediaUrl(m.storage_path)!, alt: m.alt_text ?? l.title }))}
              />
            ) : (
              <div className="aspect-[16/9] overflow-hidden rounded-card">
                <NoPhoto size={120} />
              </div>
            )}
          </section>

          {l.description && (
            <section className="reveal">
              <h2 className="mb-2 text-xl font-bold">Descripción</h2>
              <p className="whitespace-pre-line leading-relaxed">{l.description}</p>
            </section>
          )}

          {videos.length > 0 && (
            <section className="reveal">
              <h2 className="mb-3 text-xl font-bold">{videos.length > 1 ? "Videos" : "Video"}</h2>
              <div className="space-y-4">
                {videos.map((url, i) => {
                  const vid = videoEmbedUrl(url);
                  if (!vid) return null;
                  if (vid.type === "youtube") {
                    return (
                      <div key={url} className="relative aspect-video overflow-hidden rounded-card">
                        <iframe
                          src={vid.embedUrl}
                          title={`Video ${i + 1} de la publicación`}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="absolute inset-0 h-full w-full"
                        />
                      </div>
                    );
                  }
                  // Instagram: no admite iframe; mostramos botón de enlace
                  return (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary inline-flex gap-2"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2.163c3.204 0 3.584.012 4.85.07 1.366.062 2.633.334 3.608 1.308.974.975 1.246 2.242 1.308 3.608.058 1.265.069 1.645.069 4.851s-.011 3.586-.069 4.851c-.062 1.366-.334 2.633-1.308 3.608-.975.974-2.242 1.246-3.608 1.308-1.265.058-1.645.069-4.85.069s-3.585-.011-4.851-.069c-1.366-.062-2.633-.334-3.608-1.308-.974-.975-1.246-2.242-1.308-3.608C2.175 15.586 2.163 15.206 2.163 12s.012-3.584.07-4.85c.062-1.366.334-2.633 1.308-3.608.975-.974 2.242-1.246 3.608-1.308C8.415 2.175 8.796 2.163 12 2.163zm0-2.163C8.741 0 8.332.014 7.052.072 5.197.157 3.355.673 2.014 2.014.673 3.355.157 5.197.072 7.052.014 8.332 0 8.741 0 12c0 3.259.014 3.668.072 4.948.085 1.855.601 3.697 1.942 5.038 1.341 1.341 3.183 1.857 5.038 1.942C8.332 23.986 8.741 24 12 24s3.668-.014 4.948-.072c1.855-.085 3.697-.601 5.038-1.942 1.341-1.341 1.857-3.183 1.942-5.038.058-1.28.072-1.689.072-4.948s-.014-3.668-.072-4.948c-.085-1.855-.601-3.697-1.942-5.038C20.645.673 18.803.157 16.948.072 15.668.014 15.259 0 12 0z"/><path d="M12 5.838a6.162 6.162 0 1 0 0 12.324A6.162 6.162 0 0 0 12 5.838zm0 10.162a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg>
                      Ver en Instagram
                    </a>
                  );
                })}
              </div>
            </section>
          )}

          {l.attributes.length > 0 && (
            <section className="reveal">
              <h2 className="mb-3 text-xl font-bold">Características y servicios</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {l.attributes.map((a) => {
                  const text = renderValue(a.value);
                  if (text === undefined) return null;
                  return (
                    <li key={a.label} className="rounded-xl bg-surface px-3 py-2 text-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-md">
                      <span className="font-semibold">{a.label}</span>
                      {text ? <span className="text-muted">: {text}</span> : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {(l.hours || l.official_url) && (
            <section className="reveal">
              <h2 className="mb-3 text-xl font-bold">Datos útiles</h2>
              <ul className="space-y-2 text-sm">
                {l.hours && (
                  <li className="flex items-start gap-2">
                    <Clock size={18} className="mt-0.5 shrink-0 text-turquoise" aria-hidden />
                    <span><span className="font-semibold">Horarios:</span> <span className="whitespace-pre-line">{l.hours}</span></span>
                  </li>
                )}
                {l.official_url && (
                  <li className="flex items-start gap-2">
                    <Globe size={18} className="mt-0.5 shrink-0 text-turquoise" aria-hidden />
                    <span>
                      <span className="font-semibold">Sitio oficial: </span>
                      <a href={externalUrl(l.official_url)} target="_blank" rel="noopener noreferrer" className="break-all text-turquoise underline">
                        {l.official_url.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
                      </a>
                    </span>
                  </li>
                )}
              </ul>
            </section>
          )}

          <section className="reveal">
            <h2 className="mb-2 text-xl font-bold">Ubicación</h2>
            <p className="mb-3 flex items-start gap-2">
              <MapPin size={18} className="mt-0.5 shrink-0 text-turquoise" aria-hidden />
              <span>
                {l.address ? `${l.address}, ` : ""}
                {l.locality}, {l.province}
              </span>
            </p>
            {l.lat != null && l.lng != null && (
              <MapboxMap lat={l.lat} lng={l.lng} title={l.title} className="mb-3 h-64 w-full rounded-card overflow-hidden" />
            )}
            {l.how_to_get_there && (
              <p className="mb-3 whitespace-pre-line text-sm leading-relaxed text-muted">
                <span className="font-semibold text-navy">Cómo llegar: </span>
                {l.how_to_get_there}
              </p>
            )}
            {mapsHref && (
              <a href={mapsHref} target="_blank" rel="noopener noreferrer" className="btn btn-ghost inline-flex">
                <Navigation size={16} aria-hidden /> Cómo llegar
              </a>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="anim-fade-up space-y-4 rounded-card border border-border-soft p-5 shadow-sm" style={{ "--d": 2 } as React.CSSProperties}>
            {l.category && (
              <p className="text-xs font-semibold uppercase tracking-wider text-turquoise">{l.category.name}</p>
            )}
            <h1 className="text-2xl font-bold leading-tight">{l.title}</h1>
            {p && <p className="text-sm text-muted">Ofrece {p.business_name}</p>}
            {l.is_editorial ? (
              <p className="text-2xl font-bold text-turquoise">Gratuito</p>
            ) : (
              <p>
                <span className="text-muted">Desde </span>
                <span className="text-2xl font-bold">{formatPrice(l.price_from)}</span>
                {unit && <span className="text-muted"> {unit}</span>}
              </p>
            )}

            <FavoriteButton listingId={l.id} initialFavorited={favoriteIds.has(l.id)} size="detail" />
            <AddToTripButton
              listingId={l.id}
              trips={trips.map((t) => ({ id: t.id, title: t.title }))}
              loggedIn={user !== null}
              returnTo={`/publicacion/${l.slug}`}
            />

            <div className="grid gap-2">
              {p?.whatsapp && (
                <TrackedLink
                  listingId={l.id}
                  type="click_whatsapp"
                  href={whatsappLink(p.whatsapp, `Hola, vi "${l.title}" en Vivitravels y quiero consultar disponibilidad.`)}
                  className="btn btn-primary w-full"
                >
                  <MessageCircle size={18} aria-hidden /> Consultar por WhatsApp
                </TrackedLink>
              )}
              {p?.email && (
                <TrackedLink listingId={l.id} type="click_mail" href={`mailto:${p.email}`} className={btn}>
                  <Mail size={18} aria-hidden /> Enviar mail
                </TrackedLink>
              )}
              {p?.phone && (
                <TrackedLink listingId={l.id} type="click_phone" href={`tel:${p.phone.replace(/\s/g, "")}`} className={outline}>
                  <Phone size={18} aria-hidden /> Llamar
                </TrackedLink>
              )}
              {p?.instagram && (
                <TrackedLink
                  listingId={l.id}
                  type="click_instagram"
                  href={externalUrl(p.instagram, "https://instagram.com/")}
                  className={outline}
                >
                  <Instagram size={18} aria-hidden /> Instagram
                </TrackedLink>
              )}
              {p?.facebook && (
                <TrackedLink
                  listingId={l.id}
                  type="click_facebook"
                  href={externalUrl(p.facebook, "https://facebook.com/")}
                  className={outline}
                >
                  <Facebook size={18} aria-hidden /> Facebook
                </TrackedLink>
              )}
              {p?.website && (
                <TrackedLink listingId={l.id} type="click_web" href={externalUrl(p.website)} className={outline}>
                  <Globe size={18} aria-hidden /> Visitar sitio web
                </TrackedLink>
              )}
            </div>

            <p className="rounded-xl bg-surface p-3 text-xs text-muted">
              En Vivitravels no gestionamos reservas. Contactá directamente con el prestador para consultar
              disponibilidad, precios y condiciones.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
