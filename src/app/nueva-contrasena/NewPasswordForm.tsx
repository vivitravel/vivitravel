"use client";

import { useActionState } from "react";
import { updatePassword } from "@/app/actions/password";

const input =
  "rounded-lg border border-border-soft bg-white px-4 py-2.5 text-sm text-navy outline-none transition duration-200 focus:border-turquoise focus:ring-4 focus:ring-turquoise/15";

export function NewPasswordForm() {
  const [error, action, pending] = useActionState(updatePassword, null);

  return (
    <form action={action} className="flex flex-col gap-4">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-semibold text-navy">Contraseña nueva</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={6} required className={input} />
        <span className="text-xs text-navy/50">Al menos 6 caracteres.</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="confirmar" className="text-sm font-semibold text-navy">Repetila</label>
        <input id="confirmar" name="confirmar" type="password" autoComplete="new-password" minLength={6} required className={input} />
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary mt-2 w-full text-sm disabled:opacity-60">
        {pending ? "Guardando…" : "Guardar contraseña"}
      </button>
    </form>
  );
}
