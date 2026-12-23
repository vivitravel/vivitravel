"use client";

import { useLayoutEffect, useState, useTransition } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { setListingStatus, setListingFeatured, deleteListingAdmin } from "@/app/actions/admin";
import { showToast } from "@/components/Toaster";
import { confirmDialog } from "@/components/ConfirmDialog";

type Props = {
  listingId: string;
  currentStatus: string;
  featured: boolean;
  isEditorial?: boolean;
  /** En la lista muestra el botón "Revisar"; en la propia pantalla de revisión no. */
  showReview?: boolean;
};

type Result = { ok: boolean; message: string; warning?: boolean };

export function PublicacionActions({ listingId, currentStatus, featured, isEditorial = false, showReview = false }: Props) {
  const [pending, startTransition] = useTransition();
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  // Next conserva la pantalla al navegar: ni el aviso ni el formulario tienen que seguir ahí al volver.
  useLayoutEffect(
    () => () => {
      setResult(null);
      setShowRejectForm(false);
      setRejectReason("");
    },
    [],
  );

  const run = (fn: () => Promise<Result>, onOk?: () => void) => {
    setResult(null);
    startTransition(async () => {
      try {
        const r = await fn();
        setResult(r);
        // En la lista filtrada la fila puede desaparecer con su aviso: lo importante va en un cartel aparte.
        if (showReview && (!r.ok || r.warning)) showToast(r.message, r.ok ? "warning" : "error");
        if (r.ok) onOk?.();
      } catch (e) {
        unstable_rethrow(e); // la redirección después de eliminar
        setResult({ ok: false, message: "No pudimos hacer el cambio. Revisá tu conexión y probá de nuevo." });
      }
    });
  };

  const closeRejectForm = () => {
    setShowRejectForm(false);
    setRejectReason("");
  };

  const publish = () => run(() => setListingStatus(listingId, "published"), closeRejectForm);

  const pause = async () => {
    const ok = await confirmDialog({
      title: "¿Pausar esta publicación?",
      message: "Deja de verse en el sitio. Después se puede volver a publicar.",
      confirmLabel: "Pausar",
    });
    if (ok) run(() => setListingStatus(listingId, "paused"), closeRejectForm);
  };

  const handleReject = () => {
    if (!rejectReason.trim()) return;
    run(() => setListingStatus(listingId, "rejected", rejectReason.trim()), closeRejectForm);
  };

  const publishLabel =
    currentStatus === "in_review" || currentStatus === "rejected"
      ? isEditorial ? "Publicar" : "Aprobar y publicar"
      : currentStatus === "paused" ? "Volver a publicar" : "Publicar";

  // En la lista solo se rechaza lo que está en revisión; el resto, desde la pantalla de la publicación.
  const canReject =
    !isEditorial &&
    (currentStatus === "in_review" || (!showReview && (currentStatus === "published" || currentStatus === "paused")));

  // En la pantalla de la publicación los botones son más grandes, cómodos para el celular.
  const size = showReview ? "px-2.5 py-1 text-xs" : "min-h-11 px-4 text-sm sm:min-h-9";
  const button = `rounded-lg font-semibold disabled:opacity-50 ${size}`;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {currentStatus !== "published" && (
          <button type="button" onClick={publish} disabled={pending} className={`${button} bg-turquoise text-white hover:opacity-90`}>
            {publishLabel}
          </button>
        )}
        {currentStatus === "published" && (
          <button type="button" onClick={pause} disabled={pending} className={`${button} border border-border-soft bg-white text-navy hover:bg-surface`}>
            Pausar
          </button>
        )}
        {canReject && (
          <button
            type="button"
            onClick={() => setShowRejectForm((v) => !v)}
            disabled={pending}
            aria-expanded={showRejectForm}
            className={`${button} bg-red-100 text-red-700 hover:bg-red-200`}
          >
            Rechazar
          </button>
        )}
        <button
          type="button"
          onClick={() => run(() => setListingFeatured(listingId, !featured))}
          disabled={pending}
          title={featured ? "Quitar destacado" : "Marcar como destacada"}
          className={`${button} ${
            featured
              ? "bg-orange/15 text-orange hover:bg-orange/25"
              : "border border-border-soft text-muted hover:bg-surface"
          }`}
        >
          {featured ? "★ Quitar" : "☆ Destacar"}
        </button>
        {showReview && (
          <Link
            href={`/admin/publicaciones/${listingId}`}
            className="rounded-lg border border-turquoise px-2.5 py-1 text-xs font-semibold text-turquoise hover:bg-turquoise hover:text-white"
          >
            Revisar
          </Link>
        )}
        <button
          type="button"
          onClick={async () => {
            const ok = await confirmDialog({
              title: "¿Eliminar esta publicación?",
              message: "Se borra del sitio con sus fotos y no se puede recuperar.",
              confirmLabel: "Eliminar",
              danger: true,
            });
            if (ok) run(() => deleteListingAdmin(listingId, !showReview));
          }}
          disabled={pending}
          className={`rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50 ${size}`}
        >
          Eliminar
        </button>
      </div>

      {canReject && showRejectForm && (
        <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-3">
          <label className="block text-xs font-semibold text-red-800">
            Motivo del rechazo (el prestador lo ve y le llega por mail)
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Por ejemplo: faltan fotos del lugar."
              rows={3}
              className="mt-1 block w-full min-w-52 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-normal text-navy placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-red-300"
            />
          </label>
          {currentStatus === "published" && (
            <p className="text-xs text-red-800">Al rechazarla deja de verse en el sitio.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleReject}
              disabled={pending || !rejectReason.trim()}
              className={`${button} bg-red-700 text-white hover:bg-red-800`}
            >
              {currentStatus === "published" ? "Rechazar y sacar del sitio" : "Confirmar rechazo"}
            </button>
            <button
              type="button"
              onClick={closeRejectForm}
              disabled={pending}
              className={`${button} border border-red-200 bg-white text-red-700 hover:bg-red-100`}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {pending && <p role="status" className="text-xs text-muted">Guardando…</p>}
      {result && (
        <p
          role={result.ok ? "status" : "alert"}
          className={`rounded-lg px-3 py-2 ${showReview ? "max-w-xs text-xs" : "text-sm"} ${
            result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"
          }`}
        >
          {result.message}
        </p>
      )}
    </div>
  );
}
