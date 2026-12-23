"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";

type Options = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Acciones que no se pueden deshacer: el botón de confirmar va en rojo. */
  danger?: boolean;
};

type Pending = Options & { resolve: (ok: boolean) => void };

const EVENT = "vt-confirm";

/** Pide confirmación con un cuadro propio del sitio. Devuelve true si la persona confirma. */
export function confirmDialog(options: Options): Promise<boolean> {
  return new Promise((resolve) => {
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { ...options, resolve } }));
  });
}

/** Se monta una sola vez en el layout. */
export function ConfirmHost() {
  const [current, setCurrent] = useState<Pending | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onAsk = (e: Event) => {
      const detail = (e as CustomEvent<Pending>).detail;
      returnFocus.current = document.activeElement as HTMLElement | null;
      // Si ya había una pregunta abierta, se cancela antes de mostrar la nueva.
      setCurrent((prev) => {
        prev?.resolve(false);
        return detail;
      });
    };
    window.addEventListener(EVENT, onAsk);
    return () => window.removeEventListener(EVENT, onAsk);
  }, []);

  function close(ok: boolean) {
    current?.resolve(ok);
    setCurrent(null);
    returnFocus.current?.focus?.();
  }

  // El foco arranca en "Cancelar": confirmar tiene que ser una decisión, no un Enter de más.
  useEffect(() => {
    if (current) cancelRef.current?.focus();
  }, [current]);

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-navy/50 p-4 print:hidden"
      onMouseDown={(e) => e.target === e.currentTarget && close(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") close(false);
        // Mantiene el foco dentro del cuadro mientras está abierto.
        if (e.key === "Tab") {
          const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>("button");
          const first = buttons[0];
          const last = buttons[buttons.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby={current.message ? "confirm-message" : undefined}
        className="menu-in w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${current.danger ? "bg-red-100 text-red-600" : "bg-orange/15 text-orange"}`}>
            <AlertTriangle size={18} aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 id="confirm-title" className="break-words text-base font-bold text-navy">{current.title}</h2>
            {current.message && (
              <p id="confirm-message" className="mt-1 break-words text-sm text-muted">{current.message}</p>
            )}
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={() => close(false)}
            className="min-h-10 rounded-lg border border-border-soft px-4 text-sm font-semibold text-navy hover:bg-surface"
          >
            {current.cancelLabel ?? "Cancelar"}
          </button>
          <button
            type="button"
            onClick={() => close(true)}
            className={`min-h-10 rounded-lg px-4 text-sm font-semibold text-white ${current.danger ? "bg-red-600 hover:bg-red-700" : "bg-turquoise hover:opacity-90"}`}
          >
            {current.confirmLabel ?? "Confirmar"}
          </button>
        </div>
      </div>
    </div>
  );
}
