import { expiryInfo, fmtDate, fmtMoney, TONE_CLASS, type SubscriptionRow } from "@/lib/subscription-format";

export function CurrentPlan({
  current,
  now,
  activeListings,
  pausedListings,
  allPaused,
}: {
  current: SubscriptionRow | null;
  now: number;
  activeListings: number;
  /** Las que se pausaron solas por vencimiento y se reactivan al renovar el plan. */
  pausedListings: number;
  /** Todas las pausadas, también las que pausó el admin o el prestador. */
  allPaused: number;
}) {
  if (!current) {
    return (
      <section className="rounded-card border border-red-200 bg-red-50 p-5">
        <p className="font-bold text-red-800">Sin plan activo</p>
        <p className="mt-1 text-sm text-red-800">
          Sus publicaciones no están visibles{allPaused > 0 ? ` (${allPaused} pausadas)` : ""}. Activá un plan abajo.
          {pausedListings > 0 && pausedListings !== allPaused && ` Al activarlo se pueden volver a publicar ${pausedListings}: el resto las pausó el prestador o el equipo.`}
        </p>
      </section>
    );
  }

  const info = expiryInfo(current.expires_at, now);
  const max = current.plans?.max_listings ?? null;

  return (
    <section className="rounded-card border border-border-soft bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Plan actual</p>
          <p className="text-2xl font-bold text-navy">{current.plans?.name ?? "—"}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${TONE_CLASS[info.tone]}`}>{info.label}</span>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted">Vencimiento</dt>
          <dd className="font-semibold text-navy">{fmtDate(current.expires_at)}</dd>
        </div>
        <div>
          <dt className="text-muted">Publicaciones activas</dt>
          <dd className="font-semibold text-navy">
            {activeListings}
            {max !== null && ` de ${max}`}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Pausadas</dt>
          <dd className="font-semibold text-navy">
            {allPaused}
            {allPaused > 0 && pausedListings !== allPaused && (
              <span className="block text-xs font-normal text-muted">
                {pausedListings === 0
                  ? "Las pausó el prestador o el equipo: no se vuelven a publicar con la renovación"
                  : `Al renovar se pueden volver a publicar ${pausedListings} (hasta el tope del plan); el resto las pausó el prestador o el equipo`}
              </span>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}

const STATUS_LABEL: Record<string, string> = {
  active: "Vigente",
  expired: "Finalizado",
  suspended: "Dado de baja",
  pending: "Pendiente",
};

export function PaymentHistory({ rows }: { rows: SubscriptionRow[] }) {
  return (
    <section>
      <h3 className="mb-3 text-lg font-bold text-navy">Historial de planes y pagos</h3>
      {rows.length === 0 ? (
        <p className="rounded-card border border-dashed border-border-soft p-6 text-center text-sm text-muted">
          Todavía no hay movimientos.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-card border border-border-soft">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Vigencia</th>
                <th className="px-4 py-3">Importe</th>
                <th className="px-4 py-3">Pago</th>
                <th className="px-4 py-3">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="px-4 py-3 font-semibold text-navy">{r.plans?.name ?? "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted">
                    {fmtDate(r.starts_at)} al {fmtDate(r.expires_at)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-navy">{fmtMoney(r.amount_ars)}</td>
                  <td className="px-4 py-3 text-muted">
                    {r.payment_method ?? "—"}
                    {r.paid_at && <span className="block text-xs">{fmtDate(r.paid_at)}</span>}
                    {r.payment_reference && <span className="block break-all text-xs">Ref. {r.payment_reference}</span>}
                    {r.notes && <span className="block text-xs italic">{r.notes}</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted">{STATUS_LABEL[r.status] ?? r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
