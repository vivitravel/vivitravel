import Link from "next/link";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { ListingGallery } from "@/components/ListingGallery";

export type ReviewData = {
  title: string;
  slug: string;
  status: string;
  isEditorial: boolean;
  category: string | null;
  destination: string | null;
  address: string | null;
  locality: string;
  province: string;
  lat: number | null;
  lng: number | null;
  price: string | null;
  description: string | null;
  videoUrls: string[];
  rejectionReason: string | null;
  photos: { src: string; alt: string }[];
  attributes: { label: string; value: string }[];
  provider: {
    id: string;
    name: string;
    approved: boolean;
    contacts: { label: string; value: string }[];
  } | null;
};

export const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  draft: { label: "Borrador", cls: "bg-gray-100 text-gray-700" },
  in_review: { label: "En revisión", cls: "bg-amber-100 text-amber-800" },
  published: { label: "Publicada", cls: "bg-green-100 text-green-800" },
  paused: { label: "Pausada", cls: "bg-orange-100 text-orange-800" },
  rejected: { label: "Rechazada", cls: "bg-red-100 text-red-800" },
};

/** Lo que conviene revisar antes de aprobar. */
function warnings(d: ReviewData) {
  const list: string[] = [];
  if (d.photos.length === 0) list.push("No tiene fotos.");
  if (!d.description?.trim()) list.push("No tiene descripción.");
  if (!d.isEditorial && !d.price) list.push("No tiene precio.");
  if (d.provider && d.provider.contacts.length === 0) list.push("El prestador no cargó ningún dato de contacto.");
  return list;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-[10rem_1fr]">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="break-words text-sm font-semibold text-navy">{children}</dd>
    </div>
  );
}

export function ReviewView({ data: d, actions }: { data: ReviewData; actions: React.ReactNode }) {
  const badge = STATUS_BADGE[d.status] ?? { label: d.status, cls: "bg-gray-100 text-gray-700" };
  const issues = warnings(d);
  const mapHref =
    d.lat != null && d.lng != null ? `https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lng}` : null;

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold text-navy">{d.title}</h2>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
        </div>
        <p className="text-sm text-muted">
          {d.category}
          {d.category && (d.isEditorial || d.provider) && " · "}
          {d.isEditorial ? (
            "Lugar gratuito"
          ) : d.provider && (
            <Link href={`/admin/prestadores/${d.provider.id}`} className="font-semibold text-turquoise hover:underline">
              {d.provider.name}
            </Link>
          )}
        </p>
      </div>

      <div className="rounded-card border border-border-soft bg-surface p-4">{actions}</div>

      {d.status === "rejected" && d.rejectionReason && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          <strong>Motivo del rechazo:</strong> {d.rejectionReason}
        </p>
      )}

      {issues.length > 0 && (
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
          <ul>
            {issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </div>
      )}

      {d.photos.length > 0 && <ListingGallery photos={d.photos} />}

      <section className="rounded-card border border-border-soft bg-white p-5">
        <h3 className="mb-2 font-bold text-navy">Descripción</h3>
        <p className="whitespace-pre-line text-sm leading-relaxed text-navy">{d.description || "—"}</p>
      </section>

      <section className="rounded-card border border-border-soft bg-white px-5 py-3">
        <dl className="divide-y divide-border-soft">
          <Row label="Precio">{d.isEditorial ? "Gratuito" : (d.price ?? "—")}</Row>
          <Row label="Ubicación">
            {[d.address, d.locality, d.province].filter(Boolean).join(", ")}
            {mapHref && (
              <a href={mapHref} target="_blank" rel="noopener noreferrer" className="ml-2 inline-flex items-center gap-1 text-turquoise hover:underline">
                Ver en el mapa <ExternalLink size={12} aria-hidden />
              </a>
            )}
          </Row>
          <Row label="Destino">{d.destination ?? "Sin destino asignado"}</Row>
          {d.attributes.map((a) => (
            <Row key={a.label} label={a.label}>{a.value}</Row>
          ))}
          {d.videoUrls.length > 0 && (
            <Row label={d.videoUrls.length > 1 ? "Videos" : "Video"}>
              <span className="flex flex-col gap-1">
                {d.videoUrls.map((u) => (
                  <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="break-all text-turquoise hover:underline">{u}</a>
                ))}
              </span>
            </Row>
          )}
        </dl>
      </section>

      {d.provider && (
        <section className="rounded-card border border-border-soft bg-white px-5 py-3">
          <h3 className="py-2 font-bold text-navy">
            Prestador: {d.provider.name}
            <span className="ml-2 text-xs font-semibold text-muted">
              {d.provider.approved ? "Ya aprobado" : "Primera revisión"}
            </span>
          </h3>
          <dl className="divide-y divide-border-soft">
            {d.provider.contacts.map((c) => (
              <Row key={c.label} label={c.label}>{c.value}</Row>
            ))}
          </dl>
          <Link href={`/admin/prestadores/${d.provider.id}`} className="inline-block py-2 text-sm font-semibold text-turquoise hover:underline">
            Ver prestador, plan y pagos →
          </Link>
        </section>
      )}
    </div>
  );
}
