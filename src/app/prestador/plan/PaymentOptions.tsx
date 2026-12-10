import { ExternalLink } from "lucide-react";

export type PayablePlan = {
  id: string;
  name: string;
  reference_price_ars: number | null;
  max_listings: number | null;
  max_photos_per_listing: number | null;
  payment_url: string | null;
};

export function PaymentOptions({ plans, currentPlanId }: { plans: PayablePlan[]; currentPlanId: string | null }) {
  if (plans.length === 0) return null;
  return (
    <section>
      <h3 className="mb-1 text-lg font-bold text-navy">Pagar o cambiar de plan</h3>
      <p className="mb-3 text-sm text-muted">
        El pago se hace por Mercado Pago. Cuando lo confirmemos, activamos tu plan.
      </p>
      <ul className="space-y-2">
        {plans.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border-soft bg-white px-4 py-3">
            <div>
              <p className="font-bold text-navy">
                {p.name}
                {p.id === currentPlanId && (
                  <span className="ml-2 rounded-full bg-turquoise/10 px-2 py-0.5 text-xs font-semibold text-turquoise">Tu plan</span>
                )}
              </p>
              <p className="text-sm text-muted">
                $ {Number(p.reference_price_ars ?? 0).toLocaleString("es-AR")} por mes · {p.max_listings}{" "}
                {p.max_listings === 1 ? "publicación" : "publicaciones"} · {p.max_photos_per_listing} fotos
              </p>
            </div>
            {p.payment_url ? (
              <a href={p.payment_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary !px-4 !py-2 text-sm">
                {p.id === currentPlanId ? "Renovar" : "Pagar"} <ExternalLink size={14} aria-hidden />
              </a>
            ) : (
              <span className="text-sm text-muted">Consultanos para pagarlo</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
