"use client";

import Image from "next/image";
import { confirmDialog } from "@/components/ConfirmDialog";
import { useRef, useState, useTransition } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { ImagePlus, Star, Trash2 } from "lucide-react";
import { addListingMedia, deleteListingMedia, setListingCover } from "@/app/actions/admin";
import { mediaUrl } from "@/lib/format";

type Media = { id: string; storage_path: string; is_cover: boolean };

const MAX_MB = 8;

// Fotos de una publicación editorial: subir, elegir portada y borrar.
export function MediaManager({ listingId, title, media }: { listingId: string; title: string; media: Media[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function upload(files: File[]) {
    setError(null);
    const valid = files.filter((f) => ["image/jpeg", "image/png", "image/webp"].includes(f.type) && f.size <= MAX_MB * 1024 * 1024);
    if (valid.length < files.length) setError(`Algunas fotos no se subieron: tienen que ser JPG, PNG o WEBP de hasta ${MAX_MB} MB.`);
    if (!valid.length) return;
    const sb = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
    const paths: string[] = [];
    for (const [i, file] of valid.entries()) {
      setProgress(`Subiendo foto ${i + 1} de ${valid.length}…`);
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const path = `editorial/${listingId}/${Date.now()}-${i}.${ext}`;
      const { error: upErr } = await sb.storage.from("listing-media").upload(path, file, { contentType: file.type });
      if (upErr) {
        setError("No se pudo subir una foto. Probá de nuevo.");
        break;
      }
      paths.push(path);
    }
    setProgress(null);
    if (paths.length) startTransition(() => addListingMedia(listingId, paths, title));
  }

  return (
    <section className="space-y-3 rounded-card border border-border-soft p-5" aria-labelledby="fotos-titulo">
      <div className="flex items-center justify-between gap-3">
        <h3 id="fotos-titulo" className="font-semibold text-navy">Fotos ({media.length})</h3>
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={pending || !!progress}
          className="btn btn-secondary text-sm disabled:opacity-50"
        >
          <ImagePlus size={16} aria-hidden /> Agregar fotos
        </button>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            upload(files);
          }}
        />
      </div>

      {progress && <p className="text-sm font-semibold text-turquoise" role="status">{progress}</p>}
      {error && <p className="text-sm font-semibold text-red-600" role="alert">{error}</p>}

      {media.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-soft p-6 text-center text-sm text-muted">
          Todavía no tiene fotos. La primera que subas va a ser la portada.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {media.map((m) => (
            <li key={m.id} className="overflow-hidden rounded-xl border border-border-soft">
              <div className="relative aspect-[4/3] bg-surface">
                <Image src={mediaUrl(m.storage_path)!} alt="" fill sizes="220px" className="object-cover" />
                {m.is_cover && (
                  <span className="absolute left-2 top-2 rounded-full bg-orange px-2 py-0.5 text-xs font-bold text-navy">Portada</span>
                )}
              </div>
              <div className="flex justify-between gap-1 p-2">
                <button
                  type="button"
                  disabled={pending || m.is_cover}
                  onClick={() => startTransition(() => setListingCover(m.id))}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-navy hover:bg-surface disabled:opacity-40"
                >
                  <Star size={14} aria-hidden /> Portada
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={async () => {
                    const ok = await confirmDialog({ title: "¿Borrar esta foto?", message: "No se puede recuperar.", confirmLabel: "Borrar", danger: true });
                    if (ok) startTransition(() => deleteListingMedia(m.id));
                  }}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
                >
                  <Trash2 size={14} aria-hidden /> Borrar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
