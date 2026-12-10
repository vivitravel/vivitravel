"use client";

import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";
import { renameTrip } from "@/app/actions/trip";

/** Nombre de la ruta, con edición en el lugar. */
export function TripTitle({ tripId, title }: { tripId: string; title: string }) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!editing) {
    return (
      <div className="flex items-start gap-2">
        <h1 className="break-words text-2xl font-bold text-navy">{title}</h1>
        <button
          type="button"
          onClick={() => { setError(null); setEditing(true); }}
          className="mt-0.5 shrink-0 rounded-lg p-1.5 text-turquoise hover:bg-surface print:hidden"
          aria-label="Cambiar el nombre de la ruta"
          title="Cambiar nombre"
        >
          <Pencil size={16} aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        const value = String(new FormData(e.currentTarget).get("title") ?? "");
        setError(null);
        startTransition(async () => {
          try {
            const result = await renameTrip(tripId, value);
            if (result.error) setError(result.error);
            else setEditing(false);
          } catch {
            setError("No pudimos guardar el nombre. Probá de nuevo.");
          }
        });
      }}
    >
      <input
        name="title"
        defaultValue={title}
        maxLength={80}
        autoFocus
        aria-label="Nombre de la ruta"
        className="w-full rounded-xl border border-border-soft bg-white px-3 py-2 text-lg font-bold text-navy focus:outline-none focus:ring-2 focus:ring-turquoise"
      />
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="btn btn-secondary !py-1.5 text-sm disabled:opacity-60">
          {pending ? "Guardando…" : "Guardar"}
        </button>
        <button type="button" onClick={() => setEditing(false)} className="btn btn-ghost !py-1.5 text-sm">
          Cancelar
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
  );
}
