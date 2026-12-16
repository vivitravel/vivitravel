export const instant = false;

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MapPin, Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getMyTrips } from "@/lib/trip-data";
import { createTrip } from "@/app/actions/trip";
import { DeleteTripButton } from "./DeleteTripButton";

export const metadata: Metadata = { title: "Mis rutas | Vivitravels" };

export default async function MisRutasPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/viajero/mi-ruta");

  const trips = await getMyTrips();

  return (
    <div>
      <div className="mb-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <MapPin size={22} className="text-turquoise" />
          <h2 className="text-xl font-bold text-navy">Mis rutas</h2>
        </div>
        <form action={async () => { "use server"; const id = await createTrip("Mi ruta"); redirect(`/viajero/mi-ruta/${id}`); }}>
          <button type="submit" className="btn btn-secondary inline-flex gap-2">
            <Plus size={16} /> Nueva ruta
          </button>
        </form>
      </div>

      {trips.length === 0 ? (
        <div className="anim-scale-in rounded-2xl border border-dashed border-border-soft p-16 text-center">
          <MapPin size={40} className="mx-auto mb-4 text-muted/40" />
          <p className="mb-2 font-semibold text-navy">Todavía no creaste ninguna ruta</p>
          <p className="mb-6 text-sm text-muted">Organizá tus viajes guardando propuestas en una ruta y compartila.</p>
          <form action={async () => { "use server"; const id = await createTrip("Mi primera ruta"); redirect(`/viajero/mi-ruta/${id}`); }}>
            <button type="submit" className="btn-secondary inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold">
              <Plus size={16} /> Crear mi primera ruta
            </button>
          </form>
        </div>
      ) : (
        <ul className="space-y-3">
          {trips.map((t, i) => (
            <li key={t.id} className="anim-fade-up" style={{ "--d": Math.min(i, 8) } as React.CSSProperties}>
              <div className="card-hover flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card border border-border-soft bg-white p-4 hover:border-turquoise/50">
              <Link href={`/viajero/mi-ruta/${t.id}`} className="flex-1 min-w-0">
                <p className="font-semibold text-navy truncate">{t.title}</p>
                <p className="text-sm text-muted mt-0.5">
                  {t.item_count} {t.item_count === 1 ? "parada" : "paradas"}
                  {t.is_public && <span className="ml-2 rounded-full bg-turquoise/15 px-2 py-0.5 text-xs font-semibold text-turquoise">Pública</span>}
                </p>
              </Link>
              <DeleteTripButton tripId={t.id} title={t.title} className="rounded-lg border-transparent hover:bg-red-50" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
