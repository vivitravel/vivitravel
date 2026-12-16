"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { requestPasswordReset } from "@/app/actions/password";

export function ResetForm({ linkError = false }: { linkError?: boolean }) {
  const [state, action, pending] = useActionState(requestPasswordReset, { sent: false, error: null });

  if (state.sent) {
    return (
      <div role="status" className="rounded-card border border-border-soft bg-surface p-5 text-center">
        <MailCheck className="mx-auto mb-3 text-turquoise" size={32} aria-hidden />
        <p className="font-bold text-navy">Revisá tu mail</p>
        <p className="mt-2 text-sm text-navy/70">
          Si hay una cuenta con ese email, te llega un link para elegir una contraseña nueva. Abrilo en este mismo
          navegador. Si no lo ves, mirá en spam.
        </p>
        <Link href="/login" className="mt-4 inline-block text-sm font-semibold text-turquoise hover:underline">
          Volver a iniciar sesión
        </Link>
      </div>
    );
  }

  const error = state.error ?? (linkError ? "Ese link ya no sirve: venció o se abrió en otro navegador. Pedí uno nuevo." : null);

  return (
    <form action={action} className="flex flex-col gap-4">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-semibold text-navy">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="tu@email.com"
          className="rounded-lg border border-border-soft bg-white px-4 py-2.5 text-sm text-navy outline-none transition duration-200 focus:border-turquoise focus:ring-4 focus:ring-turquoise/15"
        />
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary mt-2 w-full text-sm disabled:opacity-60">
        {pending ? "Enviando…" : "Enviarme el link"}
      </button>
    </form>
  );
}
