"use client";

import { useActionState, useState } from "react";
import { assignPlan, endPlan, type FormState } from "@/app/actions/subscriptions";

export type PlanOption = {
  id: string;
  name: string;
  reference_price_ars: number | null;
  is_free: boolean;
  trial_days: number | null;
  max_listings: number | null;
  max_photos_per_listing: number | null;
};

const field =
  "w-full rounded-xl border border-border-soft bg-white px-3 py-2.5 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-turquoise";
const label = "mb-1 block text-sm font-semibold text-navy";

function Message({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`rounded-xl px-4 py-3 text-sm ${state.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}
    >
      {state.message}
    </p>
  );
}

export function AssignPlanForm({
  providerId,
  plans,
  defaultPlanId,
  pausedListings,
  today,
}: {
  providerId: string;
  plans: PlanOption[];
  defaultPlanId: string;
  pausedListings: number;
  today: string;
}) {
  const [state, action, pending] = useActionState(assignPlan, null);
  const [planId, setPlanId] = useState(defaultPlanId);
  const [months, setMonths] = useState(1);
  const [amount, setAmount] = useState<string | null>(null); // null = sugerido

  const plan = plans.find((p) => p.id === planId);
  const suggested = plan && !plan.is_free ? String((plan.reference_price_ars ?? 0) * months) : "0";
  const isFree = plan?.is_free ?? false;

  return (
    <form action={action} className="space-y-4 rounded-card border border-border-soft bg-white p-5">
      <div>
        <h3 className="text-lg font-bold text-navy">Activar o renovar un plan</h3>
        <p className="text-sm text-muted">Cargalo cuando hayas confirmado que el pago llegó.</p>
      </div>
      <input type="hidden" name="provider_id" value={providerId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={label}>Plan</span>
          <select
            name="plan_id"
            value={planId}
            onChange={(e) => { setPlanId(e.target.value); setAmount(null); }}
            className={field}
          >
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.is_free ? ` (${p.trial_days ?? 30} días)` : ` · $ ${Number(p.reference_price_ars ?? 0).toLocaleString("es-AR")} por mes`}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={label}>Duración</span>
          <select
            name="months"
            value={months}
            onChange={(e) => { setMonths(Number(e.target.value)); setAmount(null); }}
            disabled={isFree}
            className={`${field} disabled:bg-surface disabled:text-muted`}
          >
            {[1, 3, 6, 12].map((m) => (
              <option key={m} value={m}>{m === 1 ? "1 mes" : `${m} meses`}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={label}>Importe cobrado (ARS)</span>
          <input
            name="amount"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={amount ?? suggested}
            onChange={(e) => setAmount(e.target.value)}
            className={field}
          />
        </label>

        <label className="block">
          <span className={label}>Fecha de pago</span>
          <input name="paid_at" type="date" defaultValue={today} className={field} />
        </label>

        <label className="block">
          <span className={label}>Medio de pago</span>
          <select name="method" defaultValue="Mercado Pago" className={field}>
            <option>Mercado Pago</option>
            <option>Transferencia</option>
            <option>Efectivo</option>
            <option>Sin cargo</option>
          </select>
        </label>

        <label className="block">
          <span className={label}>N° de operación (opcional)</span>
          <input name="reference" maxLength={80} className={field} />
        </label>
      </div>

      <label className="block">
        <span className={label}>Nota (opcional)</span>
        <input name="notes" maxLength={200} className={field} />
      </label>

      {pausedListings > 0 && (
        <label className="flex items-start gap-2 text-sm text-navy">
          <input type="checkbox" name="reactivate" defaultChecked className="mt-0.5 h-4 w-4 accent-turquoise" />
          <span>
            Volver a publicar sus publicaciones pausadas ({pausedListings}), hasta el máximo del plan
            {plan?.max_listings ? ` (${plan.max_listings})` : ""}.
          </span>
        </label>
      )}

      <Message state={state} />

      <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-60 sm:w-auto">
        {pending ? "Activando…" : "Activar plan"}
      </button>
    </form>
  );
}

export function EndPlanForm({ providerId, hasPlan }: { providerId: string; hasPlan: boolean }) {
  const [state, action, pending] = useActionState(endPlan, null);
  const [confirming, setConfirming] = useState(false);

  if (!hasPlan) return <Message state={state} />;

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="provider_id" value={providerId} />
      <Message state={state} />
      {confirming ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-800">
            Se da de baja el plan ahora y sus publicaciones se pausan. ¿Confirmás?
          </p>
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={pending} className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
              {pending ? "Dando de baja…" : "Sí, dar de baja"}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-border-soft bg-white px-4 py-2 text-sm font-semibold text-navy">
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className="text-sm font-semibold text-red-700 hover:underline">
          Dar de baja el plan
        </button>
      )}
    </form>
  );
}
