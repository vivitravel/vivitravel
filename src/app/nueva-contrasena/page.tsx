export const instant = false;

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { NewPasswordForm } from "./NewPasswordForm";

export const metadata: Metadata = { title: "Elegí tu contraseña nueva", robots: { index: false } };

export default function NewPasswordPage() {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-16">
      <div className="anim-fade-up w-full max-w-sm">
        <h1 className="mb-6 text-2xl font-bold text-navy">Elegí tu contraseña nueva</h1>
        <Suspense fallback={<p className="text-sm text-muted">Cargando…</p>}>
          <Guarded />
        </Suspense>
      </div>
    </main>
  );
}

// Solo se llega con la sesión que abre el link del mail (o ya habiendo iniciado sesión).
async function Guarded() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/recuperar-contrasena?error=link");
  return (
    <>
      <p className="mb-4 text-sm text-navy/60">Cuenta: <strong className="text-navy">{user.email}</strong></p>
      <NewPasswordForm />
    </>
  );
}
