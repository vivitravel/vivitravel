import type { ReactNode } from "react";
import { getSiteSettings } from "@/lib/data";

export type LegalData = {
  legalName: ReactNode;
  cuit: ReactNode;
  address: ReactNode;
  email: ReactNode;
  updated: ReactNode;
};

// Dato del titular: se toma de Admin > Sitio. Si falta, queda marcado para completar.
function value(v: string) {
  return v ? <strong>{v}</strong> : <mark className="rounded bg-orange/20 px-1 text-navy">[a completar]</mark>;
}

export async function getLegalData(): Promise<LegalData> {
  const s = await getSiteSettings();
  return {
    legalName: value(s.legal_name),
    cuit: value(s.cuit),
    address: value(s.legal_address),
    email: value(s.contact_email),
    updated: value(s.legal_updated),
  };
}

export function LegalLayout({ title, updated, children }: { title: string; updated: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="anim-fade-in mb-1 text-3xl font-extrabold text-navy">{title}</h1>
      <p className="mb-10 text-sm text-muted">Última actualización: {updated}</p>
      <div className="space-y-8 text-[15px] leading-relaxed text-navy/85 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-navy [&_li]:ml-5 [&_li]:list-disc [&_p+p]:mt-3 [&_ul]:mt-3 [&_ul]:space-y-2">
        {children}
      </div>
    </main>
  );
}

export function TitularData({ d, privacy = false }: { d: LegalData; privacy?: boolean }) {
  return (
    <ul>
      <li>Titular / Razón social: {d.legalName}</li>
      <li>CUIT: {d.cuit}</li>
      <li>Domicilio legal: {d.address}</li>
      <li>Correo electrónico: {d.email}</li>
      {privacy && <li>Canal de privacidad: {d.email}</li>}
    </ul>
  );
}
