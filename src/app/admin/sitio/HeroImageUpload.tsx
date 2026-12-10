"use client";

import { useState } from "react";
import { setHeroImage } from "@/app/actions/catalog";
import type { FormState } from "@/app/actions/subscriptions";
import { createClient } from "@/lib/supabase/client";
import { Message } from "../CatalogShared";

export function HeroImageUpload({ current }: { current: string | null }) {
  const [preview, setPreview] = useState(current);
  const [state, setState] = useState<FormState>(null);
  const [uploading, setUploading] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setState({ ok: false, message: "La foto pesa más de 10 MB." });
      return;
    }
    setUploading(true);
    setState(null);
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `hero/portada-${Date.now()}.${ext}`;
    const { error } = await createClient().storage.from("site-assets").upload(path, file, { contentType: file.type });
    if (error) {
      setState({ ok: false, message: "No pudimos subir la foto. Probá de nuevo." });
    } else {
      const result = await setHeroImage(path);
      setState(result);
      if (result?.ok) setPreview(URL.createObjectURL(file));
    }
    setUploading(false);
  }

  return (
    <section className="space-y-3 rounded-card border border-border-soft p-5">
      <div>
        <h3 className="font-semibold text-navy">Foto de portada</h3>
        <p className="text-sm text-muted">La imagen grande de la página de inicio. Conviene una foto horizontal y ancha.</p>
      </div>
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Foto de portada actual" className="aspect-[16/6] w-full rounded-xl object-cover" />
      ) : (
        <div className="flex aspect-[16/6] items-center justify-center rounded-xl bg-surface text-sm text-muted">Sin foto</div>
      )}
      <label className="btn btn-ghost cursor-pointer !py-2 text-sm">
        {uploading ? "Subiendo…" : "Cambiar foto"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={onChange} />
      </label>
      <Message state={state} />
    </section>
  );
}
