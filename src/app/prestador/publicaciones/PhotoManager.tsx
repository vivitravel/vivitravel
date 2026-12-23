"use client";

import { useState, useTransition } from "react";
import { confirmDialog } from "@/components/ConfirmDialog";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Star, Trash2 } from "lucide-react";
import { arrangeListingPhotos, removeListingPhoto, type PhotoResult } from "@/app/actions/listing-photos";

export type SavedPhoto = { id: string; url: string };

const button =
  "flex h-9 flex-1 items-center justify-center text-navy transition-colors hover:bg-surface hover:text-turquoise disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-navy";

/** Fotos ya subidas: se ordenan, se elige la portada y se borran. Se guarda al instante. */
export function PhotoManager({ listingId, photos }: { listingId: string; photos: SavedPhoto[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<PhotoResult>) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.error) setError(result.error);
      } catch {
        setError("No pudimos guardar el cambio. Revisá tu conexión y probá de nuevo.");
      }
    });
  }

  function reorder(from: number, to: number) {
    const ids = photos.map((p) => p.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    run(() => arrangeListingPhotos(listingId, ids));
  }

  return (
    <div>
      <p className="mb-3 text-xs text-muted">
        La primera foto es la portada. Los cambios en estas fotos se guardan al instante.
      </p>
      {error && (
        <p role="alert" className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}
      <ul aria-busy={pending} className={`grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 ${pending ? "opacity-60" : ""}`}>
        {photos.map((photo, i) => (
          <li key={photo.id} className="overflow-hidden rounded-xl border border-border-soft">
            <div className="relative aspect-[4/3] bg-surface">
              <Image src={photo.url} alt={`Foto ${i + 1}`} fill sizes="(min-width: 640px) 200px, 45vw" className="object-cover" />
              {i === 0 && (
                <span className="absolute left-2 top-2 rounded-full bg-orange px-2 py-0.5 text-xs font-bold text-navy">Portada</span>
              )}
            </div>
            <div className="flex divide-x divide-border-soft border-t border-border-soft">
              <button type="button" className={button} disabled={pending || i === 0} onClick={() => reorder(i, i - 1)} aria-label={`Mover la foto ${i + 1} antes`} title="Mover antes">
                <ChevronLeft size={18} aria-hidden />
              </button>
              <button type="button" className={button} disabled={pending || i === photos.length - 1} onClick={() => reorder(i, i + 1)} aria-label={`Mover la foto ${i + 1} después`} title="Mover después">
                <ChevronRight size={18} aria-hidden />
              </button>
              <button type="button" className={button} disabled={pending || i === 0} onClick={() => reorder(i, 0)} aria-label={`Usar la foto ${i + 1} como portada`} title="Usar como portada">
                <Star size={16} aria-hidden />
              </button>
              <button
                type="button"
                className={`${button} hover:!text-red-600`}
                disabled={pending}
                onClick={async () => {
                  const ok = await confirmDialog({ title: "¿Borrar esta foto?", message: "No se puede recuperar.", confirmLabel: "Borrar", danger: true });
                  if (ok) run(() => removeListingPhoto(listingId, photo.id));
                }}
                aria-label={`Borrar la foto ${i + 1}`}
                title="Borrar"
              >
                <Trash2 size={16} aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
