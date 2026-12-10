"use client";

import { useActionState } from "react";
import { updatePlan } from "@/app/actions/subscriptions";

export type EditablePlan = {
  id: string;
  name: string;
  reference_price_ars: number | null;
  max_listings: number | null;
  max_photos_per_listing: number | null;
  max_videos_per_listing: number;
  includes_featured: boolean;
  includes_advisory: boolean;
  includes_social: boolean;
  is_free: boolean;
  payment_url: string | null;
};

const field =
  "w-full rounded-xl border border-border-soft bg-white px-3 py-2 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-turquoise";
const label = "mb-1 block text-sm font-semibold text-navy";

export function PlanEditForm({ plan }: { plan: EditablePlan }) {
  const [state, action, pending] = useActionState(updatePlan, null);
  const includes = [
    plan.includes_featured && "Destacado",
    plan.includes_advisory && "Asesoramiento",
    plan.includes_social && "Difusión en redes",
  ].filter(Boolean);

  return (
    <form action={action} className="space-y-4 rounded-card border border-border-soft bg-white p-5">
      <input type="hidden" name="plan_id" value={plan.id} />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-bold text-navy">{plan.name}</h3>
        {includes.length > 0 && <p className="text-xs text-muted">Incluye: {includes.join(", ")}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="block">
          <span className={label}>Precio mensual</span>
          <input name="price" type="number" min={0} step={1} defaultValue={plan.reference_price_ars ?? 0} readOnly={plan.is_free} className={`${field} read-only:bg-surface read-only:text-muted`} />
        </label>
        <label className="block">
          <span className={label}>Publicaciones</span>
          <input name="max_listings" type="number" min={0} step={1} defaultValue={plan.max_listings ?? 0} className={field} />
        </label>
        <label className="block">
          <span className={label}>Fotos</span>
          <input name="max_photos" type="number" min={0} step={1} defaultValue={plan.max_photos_per_listing ?? 0} className={field} />
        </label>
        <label className="block">
          <span className={label}>Videos</span>
          <input name="max_videos" type="number" min={0} step={1} defaultValue={plan.max_videos_per_listing} className={field} />
        </label>
      </div>

      {!plan.is_free && (
        <label className="block">
          <span className={label}>Link de pago de Mercado Pago</span>
          <input name="payment_url" type="url" defaultValue={plan.payment_url ?? ""} placeholder="https://mpago.la/..." className={field} />
          <span className="mt-1 block text-xs text-muted">El prestador lo ve como botón en “Mi plan”.</span>
        </label>
      )}

      {state && (
        <p role={state.ok ? "status" : "alert"} className={`rounded-xl px-4 py-2 text-sm ${state.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {state.message}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn btn-secondary !py-2 text-sm disabled:opacity-60">
        {pending ? "Guardando…" : "Guardar cambios"}
      </button>
    </form>
  );
}
