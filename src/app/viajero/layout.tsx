export const instant = false;

export const metadata = { robots: { index: false, follow: false } };

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ViajeroNav } from "./ViajeroNav";

const BADGES = {
  viajero: { label: "Viajero", className: "bg-navy/10 text-navy/60" },
  prestador: { label: "Prestador", className: "bg-turquoise/15 text-turquoise" },
  admin: { label: "Admin", className: "bg-turquoise/15 text-turquoise" },
};

export default async function ViajeroLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  // Entra cualquier cuenta: favoritos y rutas son personales y la base solo entrega los propios.
  if (!user) redirect("/login");
  const badge = BADGES[user.rol];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-4 flex items-center gap-2 print:hidden">
        <h1 className="text-2xl font-bold text-navy">Mi cuenta</h1>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badge.className}`}>
          {badge.label}
        </span>
      </div>
      <ViajeroNav />
      <main className="mt-6">{children}</main>
    </div>
  );
}
