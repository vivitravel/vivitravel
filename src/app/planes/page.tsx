import Link from "next/link";
import type { Metadata } from "next";
import { Check, X } from "lucide-react";
import { getPlans, getSiteSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { ProviderCta } from "@/components/ProviderCta";
import { Faq } from "@/components/Faq";
import { PROVIDER_FAQ } from "@/lib/faq";
import type { Plan } from "@/lib/types";
import { DEFAULT_OG_IMAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: "Planes para prestadores",
  description:
    "Conocé los planes de Vivitravels para publicar tu negocio turístico: empezá gratis y elegí según las publicaciones, fotos y videos que necesites.",
  alternates: { canonical: "/planes" },
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: "Planes para prestadores",
    description:
      "Conocé los planes de Vivitravels para publicar tu negocio turístico: empezá gratis y elegí según las publicaciones, fotos y videos que necesites.",
    url: "/planes",
    siteName: "Vivitravels",
    locale: "es_AR",
    type: "website",
  },
};

function formatPrice(n: number) {
  if (n === 0) return "Gratis";
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(n);
}

type Feature =
  | { type: "numeric"; key: "max_listings" | "max_photos_per_listing" | "max_videos_per_listing"; label: string; unit: string; plural: string }
  | { type: "boolean"; key: "includes_advisory" | "includes_featured" | "includes_social"; label: string };

const FEATURES: Feature[] = [
  { type: "numeric",  key: "max_listings",           label: "Publicación",        unit: "publicación",           plural: "publicaciones" },
  { type: "numeric",  key: "max_photos_per_listing", label: "Fotos",              unit: "foto por publicación",  plural: "fotos por publicación" },
  { type: "numeric",  key: "max_videos_per_listing", label: "Videos",             unit: "video por publicación", plural: "videos por publicación" },
  { type: "boolean",  key: "includes_advisory",      label: "Asesoramiento"                           },
  { type: "boolean",  key: "includes_featured",      label: "Destacado en portada"                    },
  { type: "boolean",  key: "includes_social",        label: "Difusión en redes"                       },
];

export default async function PlanesPage() {
  const [plans, settings] = await Promise.all([getPlans(), getSiteSettings()]);
  // Se contacta por lo que esté cargado en Admin → Sitio.
  const contactHref = settings.contact_email
    ? `mailto:${settings.contact_email}`
    : settings.whatsapp_number
      ? whatsappLink(settings.whatsapp_number, "Hola VIVITRAVELS, quiero activar un plan para mi negocio.")
      : null;

  return (
    <main className="min-h-screen bg-surface">
      {/* Hero */}
      <section className="bg-navy px-4 py-16 text-center">
        <p className="anim-fade-up mb-2 text-sm font-semibold uppercase tracking-widest text-turquoise">Para prestadores</p>
        <h1 className="anim-fade-up mb-4 text-4xl font-bold text-white" style={{ "--d": 1 } as React.CSSProperties}>{settings.planes_title}</h1>
        <p className="anim-fade-up mx-auto max-w-xl text-lg text-white/70" style={{ "--d": 2 } as React.CSSProperties}>
          {settings.planes_subtitle}
        </p>
      </section>

      {/* Cards */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan, i) => {
            const isPopular = plan.name === "Premium";
            return (
              <div key={plan.id} className="anim-fade-up" style={{ "--d": i + 2 } as React.CSSProperties}>
              <div
                className={`card-hover relative flex h-full flex-col rounded-2xl border bg-white p-6 shadow-sm ${
                  isPopular
                    ? "border-turquoise ring-2 ring-turquoise/30 hover:ring-4 hover:shadow-[0_18px_40px_-12px_rgba(0,180,200,0.45)]"
                    : "border-border-soft hover:border-turquoise/50"
                }`}
              >
                {isPopular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-turquoise px-4 py-0.5 text-xs font-bold text-white">
                    Más elegido
                  </span>
                )}

                <div className="mb-4">
                  <h2 className="text-xl font-bold text-navy">{plan.name}</h2>
                  {plan.is_free && plan.trial_days && (
                    <p className="text-xs text-muted">Activo {plan.trial_days} días, luego se pausa</p>
                  )}
                </div>

                <div className="mb-6">
                  <span className="text-3xl font-bold text-navy">{formatPrice(plan.reference_price_ars)}</span>
                  {!plan.is_free && (
                    <span className="ml-1 text-sm text-muted">/mes</span>
                  )}
                </div>

                <ul className="mb-8 flex-1 space-y-2.5 text-sm">
                  {FEATURES.map((feature) => {
                    if (feature.type === "boolean") {
                      const val = plan[feature.key] as boolean;
                      return (
                        <li key={feature.key} className={`flex items-center gap-2 ${val ? "text-navy" : "text-muted/40 line-through"}`}>
                          {val
                            ? <Check size={15} className="shrink-0 text-turquoise" />
                            : <X size={15} className="shrink-0 text-muted/30" />}
                          {feature.label}
                        </li>
                      );
                    }
                    const n = plan[feature.key] as number;
                    const active = n > 0;
                    return (
                      <li key={feature.key} className={`flex items-center gap-2 ${active ? "text-navy" : "text-muted/40 line-through"}`}>
                        {active
                          ? <Check size={15} className="shrink-0 text-turquoise" />
                          : <X size={15} className="shrink-0 text-muted/30" />}
                        <span>
                          {active ? (
                            <>
                              <span className="font-semibold">{n}</span>{" "}
                              {n === 1 ? feature.unit : feature.plural}
                            </>
                          ) : (
                            `Sin ${feature.unit.split(" ")[0]}s`
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <ProviderCta
                  className={`block rounded-xl py-2.5 text-center text-sm font-bold transition-opacity hover:opacity-90 ${
                    isPopular
                      ? "bg-turquoise text-white"
                      : plan.is_free
                        ? "border border-border-soft text-navy hover:bg-surface"
                        : "bg-navy text-white hover:bg-navy/90"
                  }`}
                >
                  {plan.is_free ? "Registrarme gratis" : "Registrarme"}
                </ProviderCta>
              </div>
              </div>
            );
          })}
        </div>

        {/* Fine print */}
        <p className="reveal mt-10 text-center text-sm text-muted">
          {settings.planes_fine_print}
          {contactHref && (
            <>
              {" "}Para activar un plan pago,{" "}
              <a
                href={contactHref}
                {...(contactHref.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="text-turquoise underline underline-offset-2"
              >
                contactate con nuestro equipo
              </a>
              .
            </>
          )}
        </p>
      </section>

      <Faq items={PROVIDER_FAQ} heading="Preguntas frecuentes sobre los planes" className="py-14" jsonLd={false} />

      {/* CTA bottom */}
      <section className="reveal border-t border-border-soft bg-white py-14 text-center">
        <h2 className="mb-3 text-2xl font-bold text-navy">¿Ya tenés una cuenta?</h2>
        <p className="mb-6 text-muted">Entrá a tu portal de prestador y gestioná tus publicaciones.</p>
        <Link href="/prestador" className="btn-secondary inline-block rounded-xl px-8 py-3 text-sm font-bold">
          Ir a mi portal
        </Link>
      </section>
    </main>
  );
}
