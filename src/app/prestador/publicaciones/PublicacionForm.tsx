"use client";

import { useState, useTransition, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveListing } from "@/app/actions/provider";
import { createBrowserClient } from "@supabase/ssr";
import type { Category, AttributeDef } from "@/lib/types";
import { LocationPicker } from "@/components/LocationPicker";
import type { Coords } from "@/lib/geo";
import { PhotoManager, type SavedPhoto } from "./PhotoManager";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_MB = 8;

const input =
  "w-full rounded-xl border border-border-soft bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-turquoise";
const lbl = "block space-y-1";
const lblTxt = "text-sm font-semibold text-navy";

const PRICE_UNITS = [
  { value: "night", label: "Por noche" },
  { value: "person", label: "Por persona" },
  { value: "trip", label: "Por excursión" },
  { value: "day", label: "Por día" },
  { value: "other", label: "Precio desde" },
];

type Props = {
  categories: Category[];
  destinations: { id: string; name: string; province: string }[];
  providerId: string;
  /** Fotos por publicación que permite el plan vigente. */
  maxPhotos: number;
  /** Videos por publicación que permite el plan vigente (0 = sin video). */
  maxVideos: number;
  initial?: {
    id: string;
    status: string;
    title: string;
    category_id: string;
    description: string | null;
    province: string;
    locality: string;
    destination_id: string | null;
    address: string | null;
    lat: number | null;
    lng: number | null;
    price_from: number;
    price_unit: string;
    video_url: string | null;
    extra_video_urls?: string[];
    attrValues: Record<string, unknown>;
    photos: SavedPhoto[];
  };
};

// Next conserva el formulario al cambiar de pantalla. Eso sirve si se sale sin guardar,
// pero después de guardarlo tiene que volver a empezar con los datos frescos.
export function PublicacionForm(props: Props) {
  const [version, setVersion] = useState(0);
  return <Form key={version} {...props} onReset={() => setVersion((v) => v + 1)} />;
}

function Form({ categories, destinations, providerId, maxPhotos, maxVideos, initial, onReset }: Props & { onReset: () => void }) {
  const router = useRouter();
  const sent = useRef(false);
  const leftAfterSend = useRef(false);
  const errorBox = useRef<HTMLParagraphElement>(null);
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Step 1 state
  const [title, setTitle] = useState(initial?.title ?? "");
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [province, setProvince] = useState(initial?.province ?? "");
  const [locality, setLocality] = useState(initial?.locality ?? "");
  const [destinationId, setDestinationId] = useState(initial?.destination_id ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [coords, setCoords] = useState<Coords | null>(
    initial?.lat != null && initial?.lng != null ? { lat: initial.lat, lng: initial.lng } : null,
  );
  const [priceFrom, setPriceFrom] = useState(initial?.price_from ? String(initial.price_from) : "");
  const [priceUnit, setPriceUnit] = useState(initial?.price_unit ?? "other");

  // Step 2 state
  const [catAttrs, setCatAttrs] = useState<AttributeDef[]>([]);
  const [attrValues, setAttrValues] = useState<Record<string, string | string[]>>(
    Object.fromEntries(
      Object.entries(initial?.attrValues ?? {}).map(([k, v]) => [
        k,
        Array.isArray(v) ? (v as string[]) : String(v ?? ""),
      ])
    )
  );
  const [videoUrls, setVideoUrls] = useState<string[]>(() => {
    const saved = [initial?.video_url ?? "", ...(initial?.extra_video_urls ?? [])].filter(Boolean);
    return Array.from({ length: Math.max(maxVideos, saved.length, 1) }, (_, i) => saved[i] ?? "");
  });

  // Step 3 state
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const savedPhotos = initial?.photos ?? [];
  // Ya está en el sitio: se guarda sin cambiarle el estado.
  const published = initial?.status === "published";
  const totalPhotos = savedPhotos.length + files.length;
  const freeSlots = Math.max(0, maxPhotos - totalPhotos);

  // El reinicio se hace al volver a la pantalla (no al salir), cuando ya llegaron los datos guardados.
  useEffect(() => {
    if (leftAfterSend.current) {
      leftAfterSend.current = false;
      onReset();
    }
    return () => {
      if (sent.current) {
        sent.current = false;
        leftAfterSend.current = true;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // En el celular los botones quedan lejos del aviso: se lo trae a la vista.
  useEffect(() => {
    if (error) errorBox.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [error]);

  useEffect(() => {
    if (!categoryId) { setCatAttrs([]); return; }
    fetch(`/api/attributes?categoria=${categoryId}`)
      .then((r) => r.json())
      .then((data: AttributeDef[]) => setCatAttrs(data))
      .catch(() => setCatAttrs([]));
  }, [categoryId]);

  function validateStep1() {
    if (!title.trim()) return "El título es obligatorio.";
    if (!categoryId) return "Elegí una categoría.";
    if (!province.trim() || !locality.trim()) return "Provincia y localidad son obligatorias.";
    if (!priceFrom || Number(priceFrom) < 0) return "El precio es obligatorio.";
    return null;
  }

  function validateStep2() {
    const bad = catAttrs.find((a) => a.type === "number" && Number(attrValues[a.key] || 0) < 0);
    return bad ? `“${bad.label}” no puede ser un número negativo.` : null;
  }

  function handleNext() {
    const err = step === 1 ? validateStep1() : step === 2 ? validateStep2() : null;
    if (err) {
      setError(err);
      // Si es el mismo aviso de antes no cambia nada en pantalla: hay que volver a mostrarlo.
      errorBox.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    setError(null);
    setStep((s) => s + 1);
  }

  function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = ""; // permite volver a elegir el mismo archivo
    const valid = picked.filter((f) => PHOTO_TYPES.includes(f.type) && f.size <= MAX_PHOTO_MB * 1024 * 1024);
    const accepted = valid.slice(0, freeSlots);

    if (valid.length < picked.length) {
      setPhotoError(`Algunas fotos no se agregaron: tienen que ser JPG, PNG o WebP de hasta ${MAX_PHOTO_MB} MB.`);
    } else if (accepted.length < valid.length) {
      setPhotoError(`Tu plan permite hasta ${maxPhotos} fotos por publicación: agregamos ${accepted.length} de ${valid.length}.`);
    } else {
      setPhotoError(null);
    }
    setFiles((prev) => [...prev, ...accepted]);
    setPreviews((prev) => [...prev, ...accepted.map((f) => URL.createObjectURL(f))]);
  }

  function removeFile(i: number) {
    setFiles((prev) => prev.filter((_, idx) => idx !== i));
    setPreviews((prev) => prev.filter((_, idx) => idx !== i));
    setPhotoError(null);
  }

  async function handleSubmit(submitAction: "guardar" | "publicar") {
    if (sent.current) return; // ya se guardó y está cambiando de pantalla
    setError(null);
    startTransition(async () => {
      const uploadedPaths: string[] = [];

      if (files.length) {
        setUploadProgress("Subiendo fotos…");
        const sb = createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
        for (const file of files) {
          const ext = file.name.split(".").pop() ?? "jpg";
          const path = `${providerId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
          const { error: upErr } = await sb.storage.from("listing-media").upload(path, file);
          if (upErr) { setError("Error al subir una foto. Intentá de nuevo."); setUploadProgress(null); return; }
          uploadedPaths.push(path);
        }
        setUploadProgress(null);
      }

      const fd = new FormData();
      if (initial?.id) fd.append("listing_id", initial.id);
      fd.append("title", title);
      fd.append("category_id", categoryId);
      fd.append("description", description);
      fd.append("province", province);
      fd.append("locality", locality);
      fd.append("destination_id", destinationId);
      fd.append("address", address);
      fd.append("lat", coords ? String(coords.lat) : "");
      fd.append("lng", coords ? String(coords.lng) : "");
      fd.append("price_from", priceFrom);
      fd.append("price_unit", priceUnit);
      if (maxVideos > 0) {
        const filled = videoUrls.map((v) => v.trim()).filter(Boolean);
        fd.append("video_url", filled[0] ?? "");
        filled.slice(1).forEach((v) => fd.append("extra_video_url", v));
      }
      fd.append("submit_action", submitAction);

      for (const [key, val] of Object.entries(attrValues)) {
        if (Array.isArray(val)) {
          val.forEach((v) => fd.append(`attr_${key}`, v));
        } else if (val) {
          fd.append(`attr_${key}`, val);
        }
      }

      for (const path of uploadedPaths) {
        fd.append("media_path", path);
      }

      sent.current = true;
      const result = await saveListing(fd);
      if (!result) {
        router.push("/prestador");
        return;
      }
      // Publicación nueva guardada a medias: se sigue en su pantalla de edición.
      if (result.listingId && !initial) {
        router.replace(`/prestador/publicaciones/${result.listingId}/editar?aviso=${result.reason}`);
        return;
      }
      sent.current = false;
      leftAfterSend.current = false;
      if (result.photosSaved) {
        setFiles([]);
        setPreviews([]);
      }
      setError(result.error);
    });
  }

  function toggleMulti(key: string, opt: string) {
    setAttrValues((prev) => {
      const cur = prev[key];
      const arr: string[] = Array.isArray(cur) ? cur : cur ? [cur] : [];
      return {
        ...prev,
        [key]: arr.includes(opt) ? arr.filter((v) => v !== opt) : [...arr, opt],
      };
    });
  }

  const steps = ["Información", "Detalles", "Fotos y videos"];

  return (
    <div>
      {/* Stepper */}
      <div className="mb-6 flex gap-0">
        {steps.map((s, i) => (
          <div key={s} className="flex flex-1 items-center">
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${step > i + 1 ? "bg-turquoise text-white" : step === i + 1 ? "bg-navy text-white" : "bg-surface text-navy/40"}`}>
              {step > i + 1 ? "✓" : i + 1}
            </div>
            <span className={`ml-2 hidden text-sm font-semibold sm:block ${step === i + 1 ? "text-navy" : "text-navy/40"}`}>{s}</span>
            {i < steps.length - 1 && <div className={`mx-3 h-px flex-1 ${step > i + 1 ? "bg-turquoise" : "bg-border-soft"}`} />}
          </div>
        ))}
      </div>

      {error && (
        <p ref={errorBox} role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <div className="rounded-card border border-border-soft bg-white p-6">
        {/* PASO 1 */}
        {step === 1 && (
          <div className="space-y-5">
            <div className={lbl}>
              <span className={lblTxt}>Título *</span>
              <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Cabaña con vista al lago" />
            </div>
            <div className={lbl}>
              <span className={lblTxt}>Categoría *</span>
              <select className={input} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Elegí una categoría</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className={lbl}>
              <span className={lblTxt}>Descripción</span>
              <textarea className={input} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Contá tu propuesta..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className={lbl}>
                <span className={lblTxt}>Provincia *</span>
                <input className={input} value={province} onChange={(e) => setProvince(e.target.value)} placeholder="Neuquén" />
              </div>
              <div className={lbl}>
                <span className={lblTxt}>Localidad *</span>
                <input className={input} value={locality} onChange={(e) => setLocality(e.target.value)} placeholder="Bariloche" />
              </div>
            </div>
            <label className={lbl}>
              <span className={lblTxt}>Destino</span>
              <select className={input} value={destinationId} onChange={(e) => setDestinationId(e.target.value)}>
                <option value="">Ninguno de estos</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.province})</option>
                ))}
              </select>
              <span className="block text-xs text-muted">Tu publicación aparece en la página de ese destino.</span>
            </label>
            <label className={lbl}>
              <span className={lblTxt}>Dirección</span>
              <input className={input} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Av. Bustillo km 12" />
            </label>
            <div className="space-y-1">
              <span className={lblTxt}>Ubicación en el mapa</span>
              <LocationPicker value={coords} onChange={setCoords} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className={lbl}>
                <span className={lblTxt}>Precio desde (ARS) *</span>
                <input className={input} type="number" min={0} value={priceFrom} onChange={(e) => setPriceFrom(e.target.value)} placeholder="15000" />
              </div>
              <div className={lbl}>
                <span className={lblTxt}>Unidad</span>
                <select className={input} value={priceUnit} onChange={(e) => setPriceUnit(e.target.value)}>
                  {PRICE_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* PASO 2 */}
        {step === 2 && (
          <div className="space-y-5">
            {catAttrs.length > 0 && (
              <>
                <p className="font-semibold text-navy">Detalles de la categoría</p>
                {catAttrs.map((attr) => {
                  if (attr.type === "number") {
                    return (
                      <label key={attr.key} className={lbl}>
                        <span className={lblTxt}>{attr.label}</span>
                        <input
                          className={input}
                          type="number"
                          min={0}
                          step="any"
                          inputMode="decimal"
                          value={(attrValues[attr.key] as string) ?? ""}
                          onChange={(e) => setAttrValues((p) => ({ ...p, [attr.key]: e.target.value }))}
                        />
                      </label>
                    );
                  }
                  if (!attr.options || (attr.type !== "select" && attr.type !== "multiselect")) return null;
                  return (
                    <fieldset key={attr.key}>
                      <legend className={`${lblTxt} mb-2`}>{attr.label}</legend>
                      {attr.type === "select" ? (
                        <select className={input} value={(attrValues[attr.key] as string) ?? ""} onChange={(e) => setAttrValues((p) => ({ ...p, [attr.key]: e.target.value }))}>
                          <option value="">Sin especificar</option>
                          {attr.options.map((o) => <option key={o} value={o}>{o}</option>)}
                        </select>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          {attr.options.map((o) => {
                            const cur = attrValues[attr.key];
                            const checked = Array.isArray(cur) ? cur.includes(o) : cur === o;
                            return (
                              <label key={o} className="flex cursor-pointer items-center gap-2 text-sm">
                                <input type="checkbox" checked={checked} onChange={() => toggleMulti(attr.key, o)} className="h-4 w-4 rounded accent-turquoise" />
                                {o}
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </fieldset>
                  );
                })}
                <hr className="border-border-soft" />
              </>
            )}

            <p className="rounded-xl bg-surface px-4 py-3 text-sm text-navy">
              Los datos de contacto (WhatsApp, redes, web y mail) se toman de tu perfil.{" "}
              <Link href="/prestador/perfil" className="font-semibold text-turquoise underline">
                Editar mi perfil
              </Link>
            </p>

            <hr className="border-border-soft" />
            <p className="font-semibold text-navy">Video</p>
            {maxVideos < 1 ? (
              <p className="text-sm text-muted">
                Tu plan actual no incluye video.{" "}
                <Link href="/prestador/plan" className="font-semibold text-turquoise underline">Mejorá tu plan</Link>{" "}
                para mostrar uno en tu publicación.
              </p>
            ) : (
            <div className="space-y-3">
              {videoUrls.map((url, i) => (
                <div key={i} className={lbl}>
                  <span className={lblTxt}>
                    {maxVideos > 1 ? `Video ${i + 1} (link de YouTube o Instagram)` : "Link de YouTube o Instagram"}
                  </span>
                  <input
                    className={input}
                    type="url"
                    value={url}
                    onChange={(e) => setVideoUrls((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))}
                    placeholder="https://www.youtube.com/watch?v=... o https://www.instagram.com/reel/..."
                  />
                </div>
              ))}
              <span className="block text-xs text-muted">
                {maxVideos > 1 ? `Tu plan permite hasta ${maxVideos} videos. ` : ""}Se muestran en la ficha de tu publicación.
              </span>
            </div>
            )}
          </div>
        )}

        {/* PASO 3 */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className={lblTxt}>Fotos</p>
              <p className="text-sm text-muted">
                {totalPhotos} de {maxPhotos} que permite tu plan
              </p>
            </div>

            {initial && savedPhotos.length > 0 && <PhotoManager listingId={initial.id} photos={savedPhotos} />}

            {previews.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold text-navy">Fotos nuevas (se suben al guardar)</p>
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {previews.map((src, i) => (
                    <li key={src} className="relative aspect-square overflow-hidden rounded-lg">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      <button type="button" onClick={() => removeFile(i)} aria-label="Quitar esta foto" className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-xs text-white">✕</button>
                      {savedPhotos.length === 0 && i === 0 && <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-xs text-white">Portada</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {freeSlots > 0 ? (
              <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border-soft p-6 text-center hover:border-turquoise">
                <span className="text-2xl" aria-hidden>📷</span>
                <span className="text-sm text-muted">
                  {totalPhotos ? "Agregar más fotos" : "Hacé clic para seleccionar fotos"}
                </span>
                <span className="text-xs text-muted">JPG, PNG o WebP · máx. {MAX_PHOTO_MB} MB por foto</span>
                <input type="file" multiple accept={PHOTO_TYPES.join(",")} className="sr-only" onChange={handleFiles} />
              </label>
            ) : (
              <p className="rounded-xl bg-surface px-4 py-3 text-sm text-navy">
                Ya usaste las {maxPhotos} fotos de tu plan. Para agregar otra, borrá una o{" "}
                <Link href="/prestador/plan" className="font-semibold text-turquoise underline">mejorá tu plan</Link>.
              </p>
            )}

            {photoError && <p role="alert" className="text-sm text-red-700">{photoError}</p>}
            {uploadProgress && <p className="text-sm text-muted">{uploadProgress}</p>}
          </div>
        )}
      </div>

      {/* Nav de pasos */}
      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {step > 1 ? (
          <button type="button" onClick={() => setStep((s) => s - 1)} className="rounded-xl border border-border-soft px-5 py-2.5 text-sm font-semibold hover:bg-surface">
            Atrás
          </button>
        ) : <div />}

        {step < 3 ? (
          <button type="button" onClick={handleNext} className="btn-secondary rounded-xl px-6 py-2.5 text-sm font-bold">
            Siguiente
          </button>
        ) : published ? (
          <button type="button" onClick={() => handleSubmit("guardar")} disabled={pending} className="btn-secondary rounded-xl px-6 py-2.5 text-sm font-bold disabled:opacity-60">
            {pending ? "Guardando…" : "Guardar cambios"}
          </button>
        ) : (
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <button type="button" onClick={() => handleSubmit("guardar")} disabled={pending} className="rounded-xl border border-border-soft px-5 py-2.5 text-sm font-semibold hover:bg-surface disabled:opacity-60">
              {pending ? "Guardando…" : "Guardar borrador"}
            </button>
            <button type="button" onClick={() => handleSubmit("publicar")} disabled={pending} className="btn-secondary rounded-xl px-6 py-2.5 text-sm font-bold disabled:opacity-60">
              {pending ? "Enviando…" : "Enviar para revisión"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
