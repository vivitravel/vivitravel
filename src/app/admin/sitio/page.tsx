export const instant = false;
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckCircle2, ChevronDown } from "lucide-react";
import { requireAdminClient } from "@/lib/admin-guard";
import { updateSiteSettings } from "@/app/actions/admin";
import { siteAssetUrl } from "@/lib/format";
import { SITE_TEXT_DEFAULTS, type SiteTextKey } from "@/lib/types";
import { HeroImageUpload } from "./HeroImageUpload";

export const metadata: Metadata = { title: "Sitio — Admin" };

const inp =
  "w-full rounded-xl border border-border-soft bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-turquoise";

type Field = { key: string; label: string; help?: string; placeholder?: string; textarea?: boolean };

// Campo de texto de la web: el texto que se muestra si queda vacío aparece de ejemplo.
function text(key: SiteTextKey, label: string, help?: string): Field {
  const placeholder = SITE_TEXT_DEFAULTS[key].replace(/\n/g, " ");
  return { key, label, help, placeholder, textarea: placeholder.length > 35 };
}

type Group = { title: string; description: string; href?: string; fields: Field[] };

const GROUPS: Group[] = [
  {
    title: "Página de inicio",
    description: "Títulos y bajadas de la portada.",
    href: "/",
    fields: [
      text("hero_title", "Título principal"),
      text("hero_subtitle", "Texto debajo del título principal"),
      text("home_destinations_title", "Destinos: título"),
      text("home_destinations_subtitle", "Destinos: bajada"),
      text("home_themes_title", "Experiencias: título"),
      text("home_themes_subtitle", "Experiencias: bajada"),
      text("home_recommended_title", "Propuestas recomendadas: título"),
    ],
  },
  {
    title: "Publicá tu negocio",
    description: "La página que invita a los prestadores a sumarse.",
    href: "/publicar",
    fields: [
      text("publicar_title", "Título principal"),
      text("publicar_subtitle", "Texto debajo del título principal"),
      text("publicar_benefits_title", "Beneficios: título"),
      text("publicar_benefit_1", "Beneficio 1"),
      text("publicar_benefit_2", "Beneficio 2"),
      text("publicar_benefit_3", "Beneficio 3"),
      text("publicar_benefit_4", "Beneficio 4"),
      text("publicar_plans_title", "Planes: título"),
      text("publicar_plans_subtitle", "Planes: bajada"),
      text("publicar_cta_title", "Cierre de la página: título"),
      text("publicar_cta_text", "Cierre de la página: texto"),
    ],
  },
  {
    title: "Planes",
    description: "Encabezado y aclaración al pie de los planes.",
    href: "/planes",
    fields: [
      text("planes_title", "Título principal"),
      text("planes_subtitle", "Texto debajo del título"),
      text("planes_fine_print", "Letra chica debajo de los planes", "Después se agrega solo el link para contactarte, si cargaste un mail o WhatsApp."),
    ],
  },
  {
    title: "Pie de página",
    description: "Frases que se ven al final de todas las páginas.",
    fields: [
      text("footer_tagline", "Frase debajo del logo"),
      text("footer_motto", "Eslogan del renglón final"),
    ],
  },
  {
    title: "Contacto",
    description: "WhatsApp y mail. Si quedan vacíos, no se muestran.",
    fields: [
      { key: "whatsapp_number", label: "WhatsApp", help: "Con código de país y de área, sin 0 ni 15. Ej.: 5491112345678. Activa el botón flotante.", placeholder: "5491112345678" },
      { key: "contact_email", label: "Mail de contacto", placeholder: "hola@vivitravels.com.ar" },
      { key: "admin_notify_email", label: "Mail para avisos al equipo", placeholder: "equipo@vivitravels.com.ar", help: "Acá llegan los avisos de prestadores nuevos y propuestas para revisar. Si lo dejás vacío, se usa el mail de contacto." },
    ],
  },
  {
    title: "Redes sociales",
    description: "Links del pie de página. Los que queden vacíos no se muestran.",
    fields: [
      { key: "instagram_url", label: "Instagram", placeholder: "https://instagram.com/vivitravels" },
      { key: "facebook_url", label: "Facebook", placeholder: "https://facebook.com/vivitravels" },
      { key: "tiktok_url", label: "TikTok", placeholder: "https://tiktok.com/@vivitravels" },
      { key: "youtube_url", label: "YouTube", placeholder: "https://youtube.com/@vivitravels" },
    ],
  },
  {
    title: "Datos fiscales y legales",
    description: "Datos del pie de página y de los textos legales.",
    fields: [
      { key: "legal_name", label: "Razón social" },
      { key: "cuit", label: "CUIT", placeholder: "20-12345678-9" },
      { key: "legal_address", label: "Domicilio legal", help: "Se muestra en Términos, Privacidad y Cookies." },
      { key: "legal_updated", label: "Fecha de última actualización de los textos legales", placeholder: "4 de diciembre de 2026" },
      { key: "afip_data_fiscal_url", label: "Link de Data Fiscal (ARCA)", help: "El link del código QR de Data Fiscal que da ARCA. Si pegás el código HTML completo que te da ARCA, se guarda solo el link." },
    ],
  },
];

async function getValues() {
  const supabase = await requireAdminClient();
  const { data, error } = await supabase.from("site_settings").select("key, value");
  // Sin esto, un error de lectura mostraría el formulario vacío y al guardar se perdería todo.
  if (error) throw new Error(error.message);
  return Object.fromEntries((data ?? []).map((r) => [r.key, typeof r.value === "string" ? r.value : ""]));
}

type SP = Promise<Record<string, string | string[] | undefined>>;

export default function SitioPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-surface" />}>
      <SitioForm searchParams={searchParams} />
    </Suspense>
  );
}

async function SitioForm({ searchParams }: { searchParams: SP }) {
  await connection();
  const [values, sp] = await Promise.all([getValues(), searchParams]);
  const saved = sp.guardado === "1";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-navy">Sitio</h2>
        <p className="text-sm text-muted">
          Textos de la web, contacto, redes y datos legales. Tocá una sección para abrirla. En los textos, si un campo queda vacío se muestra el original (el que ves en gris).
        </p>
      </div>

      {saved && (
        <p className="flex items-center gap-2 rounded-xl bg-success/10 px-4 py-3 text-sm font-semibold text-success" role="status">
          <CheckCircle2 size={18} aria-hidden /> Cambios guardados. Ya se ven en la web.
        </p>
      )}

      <HeroImageUpload current={siteAssetUrl(values.hero_image || "hero/portada.jpg")} />

      <form action={updateSiteSettings} className="space-y-3">
        {GROUPS.map((g) => (
          <details key={g.title} className="group rounded-card border border-border-soft bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-card p-5 focus-visible:outline-3 focus-visible:outline-cyan [&::-webkit-details-marker]:hidden">
              <span>
                <span className="block font-semibold text-navy">{g.title}</span>
                <span className="block text-sm text-muted">{g.description}</span>
              </span>
              <ChevronDown size={20} className="shrink-0 text-turquoise transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="space-y-4 border-t border-border-soft p-5">
              {g.href && (
                <a href={g.href} target="_blank" className="inline-block text-sm font-semibold text-turquoise hover:underline">
                  Ver la página
                </a>
              )}
              {g.fields.map((f) => (
                <label key={f.key} className="block space-y-1">
                  <span className="text-sm font-semibold text-navy">{f.label}</span>
                  {f.textarea ? (
                    <textarea name={f.key} defaultValue={values[f.key] ?? ""} placeholder={f.placeholder} rows={3} className={inp} />
                  ) : (
                    <input name={f.key} defaultValue={values[f.key] ?? ""} placeholder={f.placeholder} className={inp} />
                  )}
                  {f.help && <span className="block text-xs text-muted">{f.help}</span>}
                </label>
              ))}
            </div>
          </details>
        ))}
        <button type="submit" className="btn btn-primary !mt-6">Guardar cambios</button>
      </form>
    </div>
  );
}
