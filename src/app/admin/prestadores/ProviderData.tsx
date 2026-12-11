import Link from "next/link";
import { externalUrl } from "@/lib/format";
import { STATUS_BADGE } from "../publicaciones/[id]/ReviewView";

export type ProviderContact = {
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  instagram: string | null;
  facebook: string | null;
};

export type ProviderListing = {
  id: string;
  title: string;
  status: string;
  address?: string | null;
  locality?: string | null;
};

/** Cómo contactar al prestador: lo que cargó en su perfil y el mail con el que entra. */
export function ContactList({ provider: p, accountEmail }: { provider: ProviderContact; accountEmail: string | null }) {
  const items = [
    { label: "WhatsApp", value: p.whatsapp, href: p.whatsapp && `https://wa.me/${p.whatsapp.replace(/\D/g, "")}` },
    { label: "Teléfono", value: p.phone, href: p.phone && `tel:${p.phone.replace(/\s/g, "")}` },
    { label: "Mail del perfil", value: p.email, href: p.email && `mailto:${p.email}` },
    { label: "Mail de la cuenta", value: accountEmail, href: accountEmail && `mailto:${accountEmail}` },
    { label: "Sitio web", value: p.website, href: p.website && externalUrl(p.website) },
    { label: "Instagram", value: p.instagram, href: p.instagram && externalUrl(p.instagram, "https://instagram.com/") },
    { label: "Facebook", value: p.facebook, href: p.facebook && externalUrl(p.facebook, "https://facebook.com/") },
  ].filter((i) => i.value);
  const noContact = ![p.whatsapp, p.phone, p.email, p.website, p.instagram, p.facebook].some(Boolean);

  return (
    <div className="space-y-2">
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {items.map((i) => (
          <div key={i.label} className="min-w-0">
            <dt className="text-xs text-muted">{i.label}</dt>
            <dd className="break-all font-semibold">
              <a
                href={i.href!}
                {...(i.href!.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="text-navy hover:text-turquoise hover:underline"
              >
                {i.value}
              </a>
            </dd>
          </div>
        ))}
      </dl>
      {noContact && <p className="text-sm text-amber-800">No cargó datos de contacto en su perfil.</p>}
    </div>
  );
}

export function ListingLinks({ listings }: { listings: ProviderListing[] }) {
  if (listings.length === 0) return <p className="text-sm text-muted">Todavía no cargó publicaciones.</p>;
  return (
    <ul className="space-y-1.5">
      {listings.map((l) => {
        const badge = STATUS_BADGE[l.status] ?? { label: l.status, cls: "bg-gray-100 text-gray-700" };
        const place = [l.address, l.locality].filter(Boolean).join(", ");
        return (
          <li key={l.id} className="text-sm">
            <Link href={`/admin/publicaciones/${l.id}`} className="mr-2 break-words font-semibold text-turquoise hover:underline">
              {l.title}
            </Link>
            <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${badge.cls}`}>
              {badge.label}
            </span>
            {place && <span className="block text-xs text-muted">{place}</span>}
          </li>
        );
      })}
    </ul>
  );
}
