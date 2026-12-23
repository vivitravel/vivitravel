"use client";

import { useState, useTransition } from "react";
import { confirmDialog } from "@/components/ConfirmDialog";
import { unstable_rethrow } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteTrip } from "@/app/actions/trip";

/**
 * Elimina una ruta entera, con confirmación. Con `leave` (cuando se está dentro de la ruta)
 * vuelve a la lista. El error ocupa un renglón propio: el contenedor tiene que ser flex-wrap.
 */
export function DeleteTripButton({
  tripId,
  title,
  leave = false,
  className,
}: {
  tripId: string;
  title: string;
  leave?: boolean;
  className: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    const ok = await confirmDialog({
      title: `¿Eliminar la ruta "${title}"?`,
      message: "Se borra con todas sus paradas y no se puede recuperar.",
      confirmLabel: "Eliminar",
      danger: true,
    });
    if (!ok) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await deleteTrip(tripId, { leave });
        if (result.error) setError(result.error);
      } catch (err) {
        unstable_rethrow(err); // la vuelta a la lista llega como una redirección
        setError("No pudimos eliminar la ruta. Revisá tu conexión y probá de nuevo.");
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        aria-label={`Eliminar la ruta ${title}`}
        title="Eliminar ruta"
        className={`flex min-h-10 min-w-11 shrink-0 items-center justify-center border text-muted transition-colors hover:border-red-300 hover:text-red-600 disabled:opacity-50 ${className}`}
      >
        <Trash2 size={16} aria-hidden />
      </button>
      {error && (
        <p role="alert" className="w-full rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 print:hidden">
          {error}
        </p>
      )}
    </>
  );
}
