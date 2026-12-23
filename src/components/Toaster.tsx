"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";

type Toast = { id: number; message: string; kind: "ok" | "warning" | "error" };

const EVENT = "vt-toast";

/** Muestra un aviso flotante desde cualquier componente del navegador. */
export function showToast(message: string, kind: Toast["kind"] = "ok") {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { message, kind } }));
}

/** Se monta una sola vez en el layout. Los avisos viven acá, fuera de la fila o pantalla que los generó. */
export function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    let next = 1;
    const onToast = (e: Event) => {
      const { message, kind } = (e as CustomEvent<{ message: string; kind: Toast["kind"] }>).detail;
      const id = next++;
      setToasts((t) => [...t.slice(-2), { id, message, kind }]);
      // Los errores y advertencias se quedan más tiempo para que dé tiempo a leerlos.
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "ok" ? 5000 : 12000);
    };
    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, []);

  if (!toasts.length) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 print:hidden">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.kind === "ok" ? "status" : "alert"}
          className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${
            t.kind === "ok"
              ? "border-turquoise/30 bg-white text-navy"
              : t.kind === "warning"
                ? "border-orange/50 bg-[#FFF3E0] text-navy"
                : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          {t.kind === "ok" ? (
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-turquoise" aria-hidden />
          ) : (
            <AlertTriangle size={18} className={`mt-0.5 shrink-0 ${t.kind === "warning" ? "text-orange" : "text-red-600"}`} aria-hidden />
          )}
          <p className="min-w-0 flex-1 break-words">{t.message}</p>
          <button
            type="button"
            aria-label="Cerrar aviso"
            onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))}
            className="shrink-0 rounded p-0.5 text-muted hover:bg-black/5"
          >
            <X size={16} aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
