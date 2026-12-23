"use client";

import { useEffect, useState, useTransition } from "react";
import { confirmDialog } from "@/components/ConfirmDialog";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { deleteListing, pauseListing, republishListing, type ListingActionResult } from "@/app/actions/provider";

const button =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-border-soft px-3 text-sm font-semibold disabled:opacity-50 sm:min-h-9";

type Props = {
  id: string;
  slug: string;
  title: string;
  status: string;
  /** Sin plan vigente no se ofrece volver a publicar. */
  canRepublish: boolean;
};

/** Botones de una publicación en la lista y el resultado de la última acción. */
export function ListingActions({ id, slug, title, status, canRepublish }: Props) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ListingActionResult | null>(null);

  // Next conserva la pantalla al navegar: el aviso no tiene que seguir ahí al volver.
  useEffect(() => () => setResult(null), []);

  function run(action: (listingId: string) => Promise<ListingActionResult>) {
    setResult(null);
    startTransition(async () => {
      try {
        setResult(await action(id));
      } catch {
        setResult({ error: "No pudimos hacer el cambio. Revisá tu conexión y probá de nuevo." });
      }
    });
  }

  async function handleDelete() {
    const ok = await confirmDialog({
      title: `¿Borrar “${title}”?`,
      message: "Se borra con sus fotos y no se puede recuperar.",
      confirmLabel: "Borrar",
      danger: true,
    });
    if (ok) run(deleteListing);
  }

  return (
    <>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {status === "published" && (
          <Link href={`/publicacion/${slug}`} target="_blank" className={`${button} min-w-11 text-turquoise hover:bg-surface sm:min-w-9`} aria-label="Ver publicación">
            <ExternalLink size={16} aria-hidden />
          </Link>
        )}
        <Link href={`/prestador/publicaciones/${id}/editar`} className={`${button} text-navy hover:bg-surface`}>
          Editar
        </Link>
        {status === "published" && (
          <button type="button" onClick={() => run(pauseListing)} disabled={pending} className={`${button} text-navy hover:bg-surface`}>
            Pausar
          </button>
        )}
        {status === "paused" && canRepublish && (
          <button type="button" onClick={() => run(republishListing)} disabled={pending} className={`${button} text-turquoise hover:bg-surface`}>
            Volver a publicar
          </button>
        )}
        <button type="button" onClick={handleDelete} disabled={pending} className={`${button} text-red-600 hover:bg-red-50`}>
          Borrar
        </button>
      </div>
      {pending && <p role="status" className="w-full text-sm text-muted">Guardando…</p>}
      {result?.error && <p role="alert" className="w-full rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{result.error}</p>}
      {result?.message && <p role="status" className="w-full rounded-xl bg-surface px-3 py-2 text-sm text-navy">{result.message}</p>}
    </>
  );
}
