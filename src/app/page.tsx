import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Bed, Briefcase, Mountain, Plane, Tent, Utensils } from "lucide-react";
import { DestinationCard } from "@/components/DestinationCard";
import { ListingCard } from "@/components/ListingCard";
import { SearchForm } from "@/components/SearchForm";
import { siteAssetUrl } from "@/lib/format";
import { getCategories, getDestinations, getFeaturedListings, getSiteSettings, getTags } from "@/lib/data";
import { Faq } from "@/components/Faq";
import { TRAVELER_FAQ } from "@/lib/faq";
import type { ListingCardData } from "@/lib/types";
import { getMyFavoriteIds } from "@/lib/user-data";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    title: "Vivitravels | Viví más destinos",
    description:
      "Descubrí destinos, alojamientos, actividades y gastronomía en toda la Argentina y contactá directo con los prestadores, sin intermediarios.",
    url: "/",
    siteName: "Vivitravels",
    locale: "es_AR",
    type: "website",
  },
};

const CATEGORY_ICON: Record<string, typeof Bed> = {
  alojamientos: Bed,
  "actividades-y-experiencias": Mountain,
  gastronomia: Utensils,
  servicios: Briefcase,
  camping: Tent,
  "tip-viajes": Plane,
};

export default function Home() {
  return (
    <main>
      <Suspense fallback={<div className="min-h-[26rem] bg-navy" />}>
        <Hero />
      </Suspense>

      {/* Datos cacheados: salen en el primer HTML, junto con la portada. Lo único que
          depende de la sesión (los corazones de favoritos) tiene su propio Suspense. */}
      <Categories />
      <FeaturedDestinations />
      <Themes />
      <Recommended />
      <Faq items={TRAVELER_FAQ} heading="Preguntas frecuentes sobre Vivitravels" className="pb-16 pt-14" />
    </main>
  );
}

async function Hero() {
  const settings = await getSiteSettings();
  const image = siteAssetUrl(settings.hero_image);
  return (
    <section className="relative isolate overflow-hidden bg-navy text-white">
      {image && (
        <Image src={image} alt="" fill priority sizes="100vw" className="anim-ken-burns -z-20 object-cover object-center" />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy/80 via-navy/45 to-navy/70" aria-hidden />
      <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
        <h1 style={{ "--d": 0 } as React.CSSProperties} className="anim-fade-up text-4xl font-bold [text-shadow:0_2px_12px_rgba(6,39,71,0.6)] md:text-5xl">
          {settings.hero_title}
        </h1>
        <p style={{ "--d": 1 } as React.CSSProperties} className="anim-fade-up mt-3 max-w-xl text-lg text-white [text-shadow:0_1px_8px_rgba(6,39,71,0.7)]">
          {settings.hero_subtitle}
        </p>
        <div style={{ "--d": 2 } as React.CSSProperties} className="anim-fade-up mt-8 rounded-2xl bg-white p-4 shadow-xl">
          <Suspense fallback={<div className="skeleton h-12" />}>
            <SearchForm />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

async function Categories() {
  const categories = await getCategories();
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12">
      <ul className="flex flex-wrap items-stretch justify-center gap-3">
        {categories.map((c, i) => {
          const Icon = CATEGORY_ICON[c.slug] ?? Briefcase;
          return (
            <li key={c.id} className="anim-fade-up flex basis-[calc(50%-0.375rem)] md:basis-[calc(33.333%-0.5rem)] lg:basis-[calc(16.666%-0.625rem)]" style={{ "--d": Math.min(i, 5) + 3 } as React.CSSProperties}>
              <Link
                href={`/buscar?categoria=${c.slug}`}
                className="group flex w-full flex-col items-center justify-center gap-3 rounded-card border border-border-soft bg-surface px-4 py-6 text-center text-sm font-semibold transition duration-200 hover:-translate-y-1 hover:border-turquoise hover:bg-white hover:shadow-[0_12px_28px_-10px_rgba(9,43,77,0.35)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-cyan md:text-base"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-turquoise shadow-sm transition duration-200 group-hover:bg-turquoise group-hover:text-white md:h-20 md:w-20">
                  <Icon className="h-8 w-8 transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:scale-110 md:h-10 md:w-10" strokeWidth={1.75} aria-hidden />
                </span>
                {c.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

async function FeaturedDestinations() {
  const [destinations, settings] = await Promise.all([getDestinations(true), getSiteSettings()]);
  return (
    <section className="mx-auto max-w-6xl px-4 pt-14">
      <div className="reveal mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">{settings.home_destinations_title}</h2>
          <p className="text-muted">{settings.home_destinations_subtitle}</p>
        </div>
        <Link href="/destinos" className="link-grow text-sm font-semibold text-turquoise">
          Ver todos los destinos
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {destinations.map((d) => (
          <li key={d.id} className="reveal-scale">
            <DestinationCard destination={d} />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Themes() {
  const [tags, settings] = await Promise.all([getTags(), getSiteSettings()]);
  return (
    <section className="mx-auto max-w-6xl px-4 pt-14">
      <div className="reveal">
        <h2 className="text-2xl font-bold">{settings.home_themes_title}</h2>
        <p className="mb-4 text-muted">{settings.home_themes_subtitle}</p>
      </div>
      <ul className="flex flex-wrap gap-3">
        {tags.map((t) => (
          <li key={t.id} className="reveal-scale">
            <Link
              href={`/buscar?tema=${t.slug}`}
              className="inline-block rounded-full border border-turquoise px-5 py-2 text-sm font-semibold text-turquoise transition duration-200 hover:-translate-y-0.5 hover:bg-turquoise hover:text-white hover:shadow-md"
            >
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Recommended() {
  const [listings, settings] = await Promise.all([getFeaturedListings(8), getSiteSettings()]);
  return (
    <section className="mx-auto max-w-6xl px-4 pt-14">
      <h2 className="reveal mb-5 text-2xl font-bold">{settings.home_recommended_title}</h2>
      {listings.length ? (
        <Suspense fallback={<ListingGrid listings={listings} />}>
          <ListingGridWithFavorites listings={listings} />
        </Suspense>
      ) : (
        <p className="rounded-card border border-dashed border-border-soft p-8 text-center text-muted">
          Muy pronto vas a encontrar acá las mejores propuestas de cada destino.
        </p>
      )}
    </section>
  );
}

async function ListingGridWithFavorites({ listings }: { listings: ListingCardData[] }) {
  return <ListingGrid listings={listings} favoriteIds={await getMyFavoriteIds()} />;
}

function ListingGrid({ listings, favoriteIds }: { listings: ListingCardData[]; favoriteIds?: Set<string> }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {listings.map((l) => (
        <li key={l.id} className="reveal-scale flex">
          <ListingCard listing={l} isFavorited={favoriteIds?.has(l.id)} />
        </li>
      ))}
    </ul>
  );
}
