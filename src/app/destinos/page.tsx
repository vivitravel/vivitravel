import type { Metadata } from "next";
import { Suspense } from "react";
import { DestinationCard } from "@/components/DestinationCard";
import { getDestinations } from "@/lib/data";
import { DEFAULT_OG_IMAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: "Destinos",
  description:
    "Explorá los destinos más buscados de la Argentina y descubrí qué hacer, dónde alojarte y dónde comer en cada uno, con contacto directo.",
  alternates: { canonical: "/destinos" },
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: "Destinos",
    description:
      "Explorá los destinos más buscados de la Argentina y descubrí qué hacer, dónde alojarte y dónde comer en cada uno, con contacto directo.",
    url: "/destinos",
    siteName: "Vivitravels",
    locale: "es_AR",
    type: "website",
  },
};

export default function DestinosPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Destinos</h1>
      <p className="mb-8 text-muted">Elegí un destino y descubrí qué hacer, dónde alojarte y dónde comer.</p>
      <Suspense>
        <DestinationGrid />
      </Suspense>
    </main>
  );
}

async function DestinationGrid() {
  const destinations = await getDestinations();
  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {destinations.map((d, i) => (
        <li key={d.id} className="anim-fade-up" style={{ "--d": Math.min(i, 8) } as React.CSSProperties}>
          <DestinationCard destination={d} />
        </li>
      ))}
    </ul>
  );
}
