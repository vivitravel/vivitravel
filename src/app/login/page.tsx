import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm, RegisterLink } from "./LoginForm";

export const metadata: Metadata = { title: "Iniciá sesión", robots: { index: false, follow: true } };

export default function LoginPage() {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-16">
      <div className="anim-fade-up w-full max-w-sm">
        <h1 className="mb-2 text-2xl font-bold text-navy">Iniciá sesión</h1>
        <p className="mb-6 text-sm text-navy/60">
          Ingresá tanto si sos <strong className="text-navy">viajero</strong> como si sos <strong className="text-navy">prestador</strong>. Te llevamos a tu panel automáticamente.
        </p>
        <p className="mb-8 text-sm text-navy/60">
          ¿No tenés cuenta?{" "}
          <Suspense>
            <RegisterLink />
          </Suspense>
        </p>

        <Suspense>
          <LoginForm />
        </Suspense>

        <p className="mt-6 text-center text-xs text-navy/50">
          ¿Olvidaste tu contraseña?{" "}
          <Link href="/recuperar-contrasena" className="text-turquoise hover:underline">
            Recuperala acá
          </Link>
        </p>
      </div>
    </main>
  );
}
