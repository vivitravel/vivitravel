"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function flash(next: "copied" | "error") {
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2500);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard.writeText(text).then(() => flash("copied"), () => flash("error"));
        }}
        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
          state === "copied"
            ? "border-turquoise bg-turquoise text-white"
            : state === "error"
              ? "border-red-300 bg-red-50 text-red-700"
              : "border-border-soft hover:bg-surface"
        }`}
      >
        {state === "copied" ? (
          <>
            <Check size={14} aria-hidden /> ¡Link copiado!
          </>
        ) : state === "error" ? (
          "No se pudo copiar"
        ) : (
          <>
            <Copy size={14} aria-hidden /> Copiar
          </>
        )}
      </button>
      <span role="status" className="sr-only">
        {state === "copied" ? "Link copiado al portapapeles" : state === "error" ? "No se pudo copiar el link" : ""}
      </span>
    </>
  );
}
