export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getMyProvider } from "@/lib/provider-data";
import { PerfilForm } from "../perfil/PerfilForm";

export const metadata: Metadata = { title: "Publicá tu negocio en Vivitravels" };

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Si ya tiene provider, ir al portal
  const provider = await getMyProvider();
  if (provider) redirect("/prestador");

  // Quien se registra como prestador ya lo es; "viajero" es una cuenta que se va a convertir.
  const isTraveler = user.rol === "viajero";

  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <div className="mb-8 text-center">
        <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-turquoise/10 text-4xl">
          🏔️
        </div>
        <h1 className="mb-2 text-2xl font-bold text-navy">Publicá tu negocio</h1>
        <p className="text-sm text-navy/60">
          Completá los datos de tu negocio para empezar a publicar en Vivitravels.
        </p>
      </div>
      {isTraveler && (
        <div role="note" className="mb-6 rounded-card border border-orange bg-orange/10 p-5 text-sm text-navy">
          <p className="mb-1 font-bold">Tu cuenta va a pasar a ser de prestador</p>
          <p>
            Vas a dejar de ver tus favoritos y tus rutas. Si querés conservarlos, usá otro email
            para la cuenta de tu negocio.
          </p>
          <Link href="/viajero/favoritos" className="mt-3 inline-block font-semibold text-turquoise underline">
            Seguir como viajero
          </Link>
        </div>
      )}
      <PerfilForm isOnboarding submitLabel={isTraveler ? "Convertir mi cuenta en prestador" : undefined} />
    </main>
  );
}
