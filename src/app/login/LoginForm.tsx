"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { login } from "@/app/actions/auth";
import { withNext } from "@/lib/safe-next";

export function RegisterLink() {
  const next = useSearchParams().get("next");
  return (
    <Link href={withNext("/registro", next)} className="font-semibold text-turquoise hover:underline">
      Registrate gratis
    </Link>
  );
}

export function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next");
  const confirmed = params.get("confirmado") === "1";
  const [error, action, pending] = useActionState(login, null);

  return (
    <form action={action} className="flex flex-col gap-4">
      {confirmed && (
        <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">
          ¡Listo! Confirmamos tu cuenta. Ya podés iniciar sesión.
        </p>
      )}
      {next && <input type="hidden" name="next" value={next} />}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-semibold text-navy">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="rounded-lg border border-border-soft bg-white px-4 py-2.5 text-sm text-navy outline-none transition duration-200 focus:border-turquoise focus:ring-4 focus:ring-turquoise/15"
          placeholder="tu@email.com"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-semibold text-navy">
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="rounded-lg border border-border-soft bg-white px-4 py-2.5 text-sm text-navy outline-none transition duration-200 focus:border-turquoise focus:ring-4 focus:ring-turquoise/15"
          placeholder="••••••••"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="btn-primary mt-2 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
      >
        {pending ? "Entrando…" : "Entrá"}
      </button>
    </form>
  );
}
