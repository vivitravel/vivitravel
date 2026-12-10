"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Plus, Check, ChevronDown } from "lucide-react";
import { addListingToTrip } from "@/app/actions/trip";
import { trackEvent } from "@/components/tracking";
import { withNext } from "@/lib/safe-next";

type Trip = { id: string; title: string };

export function AddToTripButton({
  listingId,
  trips,
  loggedIn,
  returnTo,
}: {
  listingId: string;
  trips: Trip[];
  loggedIn: boolean;
  /** Ruta de esta ficha, para volver acá después de iniciar sesión */
  returnTo: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleAdd(tripId: string | null) {
    setOpen(false);
    setFailed(false);
    startTransition(async () => {
      const result = await addListingToTrip(tripId, listingId).catch(() => ({ error: "failed" as const }));
      if ("error" in result) {
        // La sesión pudo vencer con la página abierta
        if (result.error === "login_required") router.push(withNext("/login", returnTo));
        else setFailed(true);
        return;
      }
      trackEvent(listingId, "add_to_trip");
      setAdded(result.tripId);
    });
  }

  // Next conserva el estado al navegar: si esa ruta ya se borró (o cambió la cuenta),
  // volvemos a mostrar el botón en vez de un link roto.
  if (added && trips.some((t) => t.id === added)) {
    return (
      <Link
        href={`/viajero/mi-ruta/${added}`}
        className="btn btn-secondary w-full inline-flex items-center justify-center gap-2 !bg-turquoise/10 !text-turquoise"
      >
        <Check size={16} /> Agregada. Ver mi ruta
      </Link>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        disabled={pending}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="btn btn-secondary w-full inline-flex items-center justify-center gap-2"
      >
        <MapPin size={16} />
        {pending ? "Agregando…" : "Agregar a mi ruta"}
        <ChevronDown size={14} className={`ml-auto transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {failed && (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          No pudimos agregarla a tu ruta. Probá de nuevo.
        </p>
      )}

      {open && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-border-soft bg-white shadow-lg">
          {!loggedIn ? (
            <div className="space-y-3 p-4 text-center">
              <p className="text-sm text-navy">Para armar tu ruta necesitás una cuenta. Es gratis.</p>
              <Link
                href={withNext("/login", returnTo)}
                onClick={() => setOpen(false)}
                className="btn btn-primary w-full"
              >
                Iniciar sesión
              </Link>
              <Link
                href={withNext("/registro?tipo=viajero", returnTo)}
                onClick={() => setOpen(false)}
                className="block text-sm font-semibold text-turquoise hover:underline"
              >
                Crear cuenta
              </Link>
            </div>
          ) : (
            <>
              {trips.length > 0 && (
                <ul>
                  {trips.map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => handleAdd(t.id)}
                        className="w-full px-4 py-2.5 text-left text-sm hover:bg-surface"
                      >
                        {t.title}
                      </button>
                    </li>
                  ))}
                  <li className="border-t border-border-soft" />
                </ul>
              )}
              <button
                type="button"
                onClick={() => handleAdd(null)}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-sm font-semibold text-turquoise hover:bg-surface"
              >
                <Plus size={14} /> Nueva ruta
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
