"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/actions/subscriptions";

export const field =
  "w-full rounded-xl border border-border-soft bg-white px-3 py-2 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-turquoise";
export const label = "mb-1 block text-sm font-semibold text-navy";

export function Message({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`rounded-xl px-4 py-2 text-sm ${state.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
      {state.message}
    </p>
  );
}

/** Botón de eliminar con confirmación en pantalla. */
export function DeleteForm({
  id,
  action,
  question,
}: {
  id: string;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  question: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [confirming, setConfirming] = useState(false);

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <Message state={state} />
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-red-800">{question}</span>
          <button type="submit" disabled={pending} className="rounded-lg bg-red-700 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60">
            {pending ? "Eliminando…" : "Sí, eliminar"}
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-border-soft px-3 py-1.5 text-sm font-semibold text-navy">
            Cancelar
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className="text-sm font-semibold text-red-700 hover:underline">
          Eliminar
        </button>
      )}
    </form>
  );
}
