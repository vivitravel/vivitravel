"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, ChevronUp, Clock, Pencil, Trash2 } from "lucide-react";
import { arrangeTripItem, removeFromTrip, updateTripItem, type TripEditResult } from "@/app/actions/trip";

export type ItineraryStop = {
  id: string;
  day: number;
  position: number;
  time_note: string | null;
  note: string | null;
  title: string;
  slug: string | null;
  place: string;
  cover: string | null;
};

const iconButton =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-soft text-navy transition-colors hover:border-turquoise hover:text-turquoise disabled:cursor-default disabled:opacity-30 disabled:hover:border-border-soft disabled:hover:text-navy";
const field =
  "w-full rounded-xl border border-border-soft bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-turquoise";

/** Paradas de la ruta agrupadas por día, con orden, día, horario y nota editables. */
export function Itinerary({ tripId, stops }: { tripId: string; stops: ItineraryStop[] }) {
  const [pending, startTransition] = useTransition();
  // El borrador vive acá: si la parada cambia de día mientras se edita, no se pierde lo escrito.
  const [draft, setDraft] = useState<{ id: string; time_note: string; note: string } | null>(null);
  const [error, setError] = useState<{ id: string; message: string } | null>(null);

  function run(id: string, action: () => Promise<TripEditResult>, onDone?: () => void) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.error) setError({ id, message: result.error });
        else onDone?.();
      } catch {
        setError({ id, message: "No pudimos guardar el cambio. Revisá tu conexión y probá de nuevo." });
      }
    });
  }

  const days = [...new Set(stops.map((s) => s.day))];
  const lastDay = days.at(-1) ?? 1;

  return (
    <div aria-busy={pending}>
      {stops.length > 1 && (
        <p className="mb-4 text-sm text-muted print:hidden">
          Ordená las paradas con las flechas y elegí en qué día va cada una.
        </p>
      )}
      <div className={`space-y-8 transition-opacity ${pending ? "opacity-60" : ""}`}>
        {days.map((day) => (
          <section key={day}>
            <h2 className="mb-3 text-sm font-bold uppercase tracking-widest text-turquoise">Día {day}</h2>
            <ol className="space-y-3">
              {stops.map((stop, index) => {
                if (stop.day !== day) return null;
                const aloneInLastDay = day === lastDay && stops.filter((s) => s.day === day).length === 1;
                return (
                  <li key={stop.id} className="rounded-card border border-border-soft bg-white p-3 print:break-inside-avoid">
                    <div className="flex gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-turquoise text-xs font-bold text-white print:border print:border-navy print:bg-white print:text-navy">
                        {index + 1}
                      </span>
                      <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">
                        {stop.cover && <Image src={stop.cover} alt="" fill sizes="80px" className="object-cover" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        {stop.slug ? (
                          <Link
                            href={`/publicacion/${stop.slug}`}
                            target="_blank"
                            className="line-clamp-2 font-semibold text-navy hover:underline"
                          >
                            {stop.title}
                          </Link>
                        ) : (
                          <p className="font-semibold text-muted">{stop.title}</p>
                        )}
                        <p className="mt-0.5 text-xs text-muted">{stop.place}</p>
                        {stop.time_note && (
                          <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-navy">
                            <Clock size={12} aria-hidden /> {stop.time_note}
                          </p>
                        )}
                        {stop.note && <p className="mt-1 whitespace-pre-line break-words text-xs text-muted">{stop.note}</p>}
                      </div>
                    </div>

                    {draft?.id === stop.id ? (
                      <form
                        className="mt-3 space-y-3 border-t border-border-soft pt-3 print:hidden"
                        onSubmit={(e) => {
                          e.preventDefault();
                          run(
                            stop.id,
                            () => updateTripItem(stop.id, { time_note: draft.time_note, note: draft.note }),
                            () => setDraft(null),
                          );
                        }}
                      >
                        <label className="block text-xs font-semibold text-navy">
                          Horario (opcional)
                          <input
                            value={draft.time_note}
                            onChange={(e) => setDraft({ ...draft, time_note: e.target.value })}
                            maxLength={40}
                            placeholder="Ej.: 10:00 o por la tarde"
                            className={`${field} mt-1 font-normal`}
                          />
                        </label>
                        <label className="block text-xs font-semibold text-navy">
                          Nota (opcional)
                          <textarea
                            value={draft.note}
                            onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                            maxLength={500}
                            rows={3}
                            placeholder="Ej.: reservar antes, llevar abrigo"
                            className={`${field} mt-1 font-normal`}
                          />
                        </label>
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => { setDraft(null); setError(null); }} className="btn btn-ghost !py-2 text-sm">
                            Cancelar
                          </button>
                          <button type="submit" disabled={pending} className="btn btn-secondary !py-2 text-sm disabled:opacity-60">
                            {pending ? "Guardando…" : "Guardar"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border-soft pt-3 print:hidden">
                        <button
                          type="button"
                          className={iconButton}
                          disabled={pending || index === 0}
                          onClick={() => run(stop.id, () => arrangeTripItem(tripId, stop.id, { move: -1 }))}
                          aria-label={`Subir ${stop.title}`}
                          title="Subir"
                        >
                          <ChevronUp size={18} aria-hidden />
                        </button>
                        <button
                          type="button"
                          className={iconButton}
                          disabled={pending || index === stops.length - 1}
                          onClick={() => run(stop.id, () => arrangeTripItem(tripId, stop.id, { move: 1 }))}
                          aria-label={`Bajar ${stop.title}`}
                          title="Bajar"
                        >
                          <ChevronDown size={18} aria-hidden />
                        </button>
                        <select
                          value={stop.day}
                          disabled={pending}
                          onChange={(e) => {
                            const target = Number(e.target.value);
                            run(stop.id, () => arrangeTripItem(tripId, stop.id, { day: target }));
                          }}
                          aria-label={`Día de ${stop.title}`}
                          className="h-9 rounded-lg border border-border-soft bg-white px-2 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-turquoise"
                        >
                          {days.map((d) => (
                            <option key={d} value={d}>Día {d}</option>
                          ))}
                          {!aloneInLastDay && <option value={lastDay + 1}>Día {lastDay + 1} (nuevo)</option>}
                        </select>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => {
                            setError(null);
                            setDraft({ id: stop.id, time_note: stop.time_note ?? "", note: stop.note ?? "" });
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-turquoise hover:bg-surface"
                        >
                          <Pencil size={14} aria-hidden /> Horario y nota
                        </button>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => run(stop.id, () => removeFromTrip(stop.id))}
                          className={`${iconButton} ml-auto hover:!border-red-300 hover:!text-red-600`}
                          aria-label={`Quitar ${stop.title} de la ruta`}
                          title="Quitar de la ruta"
                        >
                          <Trash2 size={15} aria-hidden />
                        </button>
                      </div>
                    )}
                    {error?.id === stop.id && (
                      <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 print:hidden">
                        {error.message}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
