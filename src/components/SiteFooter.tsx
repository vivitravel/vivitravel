import Link from "next/link";
import { Heart, Mail } from "lucide-react";
import { getSiteSettings } from "@/lib/data";
import { externalUrl, fiscalUrl, whatsappLink } from "@/lib/format";
import { Facebook, Instagram, TikTok, WhatsApp, YouTube } from "./icons";
import { Logo } from "./Logo";

const linkCls = "block text-white/80 hover:text-white";

// Año de publicación del sitio (la página se genera una vez, así que no se calcula).
const COPYRIGHT_YEAR = 2026;

export async function SiteFooter() {
  const s = await getSiteSettings();
  const fiscal = fiscalUrl(s.afip_data_fiscal_url);

  const socials = [
    { href: s.instagram_url, label: "Instagram", Icon: Instagram },
    { href: s.facebook_url, label: "Facebook", Icon: Facebook },
    { href: s.tiktok_url, label: "TikTok", Icon: TikTok },
    { href: s.youtube_url, label: "YouTube", Icon: YouTube },
  ].filter((x) => x.href);

  return (
    <footer className="mt-16 bg-navy text-white print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="reveal space-y-4">
          <Logo light />
          <p className="text-sm text-white/80">{s.footer_tagline}</p>
          {socials.length > 0 && (
            <ul className="flex gap-2" aria-label="Redes sociales">
              {socials.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={externalUrl(href)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`VIVITRAVELS en ${label}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition duration-300 hover:-translate-y-1 hover:bg-white hover:text-navy focus-visible:outline-3 focus-visible:outline-cyan"
                  >
                    <Icon size={18} aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="reveal space-y-2 text-sm">
          <p className="font-bold">Explorá</p>
          <Link className={linkCls} href="/destinos">Destinos</Link>
          <Link className={linkCls} href="/buscar">Todas las propuestas</Link>
        </div>
        <div className="reveal space-y-2 text-sm">
          <p className="font-bold">Para prestadores</p>
          <Link className={linkCls} href="/publicar">Publicá tu negocio</Link>
          <Link className={linkCls} href="/planes">Ver planes</Link>
          <p className="pt-2 text-xs text-white/60">No gestionamos reservas. El contacto es directo con el prestador.</p>
        </div>
        <div className="reveal space-y-2 text-sm">
          <p className="font-bold">Contacto</p>
          {s.whatsapp_number && (
            <a className={`${linkCls} flex items-center gap-2`} href={whatsappLink(s.whatsapp_number)} target="_blank" rel="noopener noreferrer">
              <WhatsApp size={16} aria-hidden /> WhatsApp
            </a>
          )}
          {s.contact_email && (
            <a className={`${linkCls} flex items-center gap-2 break-all`} href={`mailto:${s.contact_email}`}>
              <Mail size={16} aria-hidden /> {s.contact_email}
            </a>
          )}
          <Link className={linkCls} href="/terminos">Términos y condiciones</Link>
          <Link className={linkCls} href="/privacidad">Política de privacidad</Link>
          <Link className={linkCls} href="/cookies">Política de cookies</Link>
        </div>
      </div>

      {(s.legal_name || s.cuit || fiscal) && (
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-white/15 px-4 py-4 text-xs text-white/70">
          <p>
            {s.legal_name}
            {s.legal_name && s.cuit && " · "}
            {s.cuit && `CUIT ${s.cuit}`}
          </p>
          {fiscal && (
            <a
              href={fiscal}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-white px-3 py-1.5 font-semibold text-navy hover:bg-surface"
            >
              Data Fiscal (ARCA)
            </a>
          )}
        </div>
      )}

      <div className="border-t border-white/15 px-4 py-4 text-center text-xs tracking-[0.2em] text-white/70">
        {s.footer_motto}
      </div>

      <div className="border-t border-white/15 px-4 py-4 text-center text-xs text-white/70">
        <p>
          © {COPYRIGHT_YEAR} ViviTravels. Todos los derechos reservados | Desarrollado por{" "}
          <a
            href="https://globalalora.com/"
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1 font-semibold text-white/90 hover:text-white hover:underline"
          >
            Global Alora
            <Heart size={12} fill="currentColor" className="text-orange" aria-hidden />
          </a>
        </p>
      </div>
    </footer>
  );
}

// Botón flotante de WhatsApp (solo si el admin cargó el número).
export async function WhatsAppFloat() {
  const s = await getSiteSettings();
  if (!s.whatsapp_number) return null;
  return (
    <a
      href={whatsappLink(s.whatsapp_number, "Hola VIVITRAVELS, quería hacer una consulta.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
      style={{ "--d": 8 } as React.CSSProperties}
      className="anim-scale-in fixed bottom-5 right-5 z-50 flex print:hidden h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_24px_-6px_rgba(9,43,77,0.45)] transition-[box-shadow,filter] duration-300 hover:shadow-[0_0_0_8px_rgba(37,211,102,0.25),0_8px_24px_-6px_rgba(9,43,77,0.45)] hover:brightness-110 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-cyan"
    >
      <WhatsApp size={30} aria-hidden />
    </a>
  );
}
