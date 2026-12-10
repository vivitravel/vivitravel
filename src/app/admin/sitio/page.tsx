export const instant = false;
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckCircle2 } from "lucide-react";
import { requireAdminClient } from "@/lib/admin-guard";
import { updateSiteSettings } from "@/app/actions/admin";
import { siteAssetUrl } from "@/lib/format";
import { HeroImageUpload } from "./HeroImageUpload";

export const metadata: Metadata = { title: "Sitio — Admin" };

const inp =
  "w-full rounded-xl border border-border-soft bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-turquoise";

type Field = { key: string; label: string; help?: string; placeholder?: string; textarea?: boolean };

const GROUPS: { title: string; fields: Field[] }[] = [
  {
    title: "Portada",
    fields: [
      { key: "hero_title", label: "Título principal", placeholder: "Descubrí. Explorá. Viví." },
      { key: "hero_subtitle", label: "Texto debajo del título", textarea: true },
    ],
  },
  {
    title: "Contacto",
    fields: [
      { key: "whatsapp_number", label: "WhatsApp", help: "Con código de país y de área, sin 0 ni 15. Ej.: 5491112345678. Activa el botón flotante.", placeholder: "5491112345678" },
      { key: "contact_email", label: "Mail de contacto", placeholder: "hola@vivitravels.com.ar" },
    ],
  },
  {
    title: "Redes sociales",
    fields: [
      { key: "instagram_url", label: "Instagram", placeholder: "https://instagram.com/vivitravels" },
      { key: "facebook_url", label: "Facebook", placeholder: "https://facebook.com/vivitravels" },
      { key: "tiktok_url", label: "TikTok", placeholder: "https://tiktok.com/@vivitravels" },
      { key: "youtube_url", label: "YouTube", placeholder: "https://youtube.com/@vivitravels" },
    ],
  },
  {
    title: "Datos fiscales y legales",
    fields: [
      { key: "legal_name", label: "Razón social" },
      { key: "cuit", label: "CUIT", placeholder: "20-12345678-9" },
      { key: "legal_address", label: "Domicilio legal", help: "Se muestra en Términos, Privacidad y Cookies." },
      { key: "legal_updated", label: "Fecha de última actualización de los textos legales", placeholder: "4 de diciembre de 2026" },
      { key: "afip_data_fiscal_url", label: "Link de Data Fiscal (ARCA)", help: "El link del código QR de Data Fiscal que da ARCA." },
    ],
  },
];

async function getValues() {
  const supabase = await requireAdminClient();
  const { data } = await supabase.from("site_settings").select("key, value");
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
        <p className="text-sm text-muted">Textos de la portada y datos del pie de página y de los textos legales. Si un campo queda vacío, no se muestra.</p>
      </div>

      {saved && (
        <p className="flex items-center gap-2 rounded-xl bg-success/10 px-4 py-3 text-sm font-semibold text-success" role="status">
          <CheckCircle2 size={18} aria-hidden /> Cambios guardados. Ya se ven en la web.
        </p>
      )}

      <HeroImageUpload current={siteAssetUrl(values.hero_image || "hero/portada.jpg")} />

      <form action={updateSiteSettings} className="space-y-6">
        {GROUPS.map((g) => (
          <fieldset key={g.title} className="space-y-4 rounded-card border border-border-soft p-5">
            <legend className="px-1 font-semibold text-navy">{g.title}</legend>
            {g.fields.map((f) => (
              <label key={f.key} className="block space-y-1">
                <span className="text-sm font-semibold text-navy">{f.label}</span>
                {f.textarea ? (
                  <textarea name={f.key} defaultValue={values[f.key] ?? ""} rows={3} className={inp} />
                ) : (
                  <input name={f.key} defaultValue={values[f.key] ?? ""} placeholder={f.placeholder} className={inp} />
                )}
                {f.help && <span className="block text-xs text-muted">{f.help}</span>}
              </label>
            ))}
          </fieldset>
        ))}
        <button type="submit" className="btn btn-primary">Guardar cambios</button>
      </form>
    </div>
  );
}
