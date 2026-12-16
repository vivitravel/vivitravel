import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetForm } from "./ResetForm";

export const metadata: Metadata = { title: "Recuperá tu contraseña", robots: { index: false } };

type SearchParams = Promise<{ error?: string }>;

export default function RecoverPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-16">
      <div className="anim-fade-up w-full max-w-sm">
        <h1 className="mb-2 text-2xl font-bold text-navy">Recuperá tu contraseña</h1>
        <p className="mb-6 text-sm text-navy/60">
          Escribí el email de tu cuenta y te mandamos un link para elegir una nueva.
        </p>
        <Suspense fallback={<ResetForm />}>
          <FormWithError searchParams={searchParams} />
        </Suspense>
        <p className="mt-6 text-center text-xs text-navy/50">
          ¿Te acordaste?{" "}
          <Link href="/login" className="text-turquoise hover:underline">Iniciá sesión</Link>
        </p>
      </div>
    </main>
  );
}

async function FormWithError({ searchParams }: { searchParams: SearchParams }) {
  const { error } = await searchParams;
  return <ResetForm linkError={error === "link"} />;
}
