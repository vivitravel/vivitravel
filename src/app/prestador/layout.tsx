export const instant = false;

export const metadata = { robots: { index: false, follow: false } };

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getMyProvider } from "@/lib/provider-data";
import { PrestadorNav } from "./PrestadorNav";

export default async function PrestadorLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  if (!user) redirect("/login");
  // Un viajero puede entrar a darse de alta: cada página redirige a /prestador/onboarding
  // si no tiene negocio. No redirigir desde acá (onboarding usa este layout: sería un bucle).
  // Sin negocio todavía no es prestador: se muestra solo el alta, sin el portal.
  if (!(await getMyProvider())) return <>{children}</>;

  return (
    <div className="panel mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-navy">Portal del prestador</h1>
            <span className="rounded-full bg-turquoise/10 px-2.5 py-0.5 text-xs font-bold text-turquoise">
              Prestador
            </span>
          </div>
          <p className="text-sm text-navy/60">Hola, {user.nombre ?? user.email.split("@")[0]}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <PrestadorNav />
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
