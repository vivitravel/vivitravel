import Link from "next/link";

type Totals = { views: number; visitors: number; contacts: number; saves: number; new_users: number };
type Ranked = { name: string; total: number };

export type Metrics = {
  current: Totals;
  previous: Totals;
  top_listings: { id: string; title: string; views: number; contacts: number }[];
  destinations: Ranked[];
  categories: Ranked[];
  channels: Ranked[];
  origins: Ranked[];
};

const nf = new Intl.NumberFormat("es-AR");

/** Variación contra el período anterior. Sin dato previo no se muestra un porcentaje engañoso. */
function Delta({ now, before }: { now: number; before: number }) {
  if (before === 0) return <p className="text-xs text-muted">{now > 0 ? "Sin datos del período anterior" : "Todavía sin datos"}</p>;
  const pct = Math.round(((now - before) / before) * 100);
  const cls = pct > 0 ? "text-green-700" : pct < 0 ? "text-red-700" : "text-muted";
  return (
    <p className={`text-xs font-semibold ${cls}`}>
      {pct > 0 ? "▲ +" : pct < 0 ? "▼ " : ""}
      {pct}% <span className="font-normal text-muted">vs. período anterior</span>
    </p>
  );
}

/** Barras horizontales de un solo color: el largo es el dato, el número está siempre escrito. */
function BarList({ title, items, empty }: { title: string; items: Ranked[]; empty: string }) {
  const max = Math.max(1, ...items.map((i) => i.total));
  return (
    <section className="rounded-card border border-border-soft bg-white p-5">
      <h3 className="mb-3 font-bold text-navy">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((i) => (
            <li key={i.name}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate text-navy">{i.name}</span>
                <span className="font-semibold tabular-nums text-navy">{nf.format(i.total)}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-surface">
                <div className="h-2 rounded-full bg-turquoise" style={{ width: `${Math.max(2, (i.total / max) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function MetricsView({ metrics: m, days }: { metrics: Metrics; days: number }) {
  const tiles = [
    { label: "Visitas a publicaciones", key: "views" as const },
    { label: "Visitas únicas", key: "visitors" as const },
    { label: "Contactos a prestadores", key: "contacts" as const },
    { label: "Guardados y rutas", key: "saves" as const },
    { label: "Usuarios nuevos", key: "new_users" as const },
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-navy">Métricas</h2>
        <nav aria-label="Período" className="flex gap-1">
          {[7, 30, 90].map((d) => (
            <Link
              key={d}
              href={`/admin?dias=${d}`}
              aria-current={d === days}
              className={`rounded-full px-3 py-1 text-sm font-semibold ${d === days ? "bg-navy text-white" : "border border-border-soft text-navy hover:bg-surface"}`}
            >
              {d} días
            </Link>
          ))}
        </nav>
      </div>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {tiles.map((t) => (
          <li key={t.key} className="rounded-card border border-border-soft bg-white p-4">
            <p className="text-sm text-muted">{t.label}</p>
            <p className="my-1 text-3xl font-bold text-navy">{nf.format(m.current[t.key])}</p>
            <Delta now={m.current[t.key]} before={m.previous[t.key]} />
          </li>
        ))}
      </ul>

      <section className="rounded-card border border-border-soft bg-white p-5">
        <h3 className="mb-3 font-bold text-navy">Publicaciones más vistas</h3>
        {m.top_listings.length === 0 ? (
          <p className="text-sm text-muted">Todavía no hay visitas en este período.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="pb-2 font-semibold">Publicación</th>
                <th className="pb-2 text-right font-semibold">Visitas</th>
                <th className="pb-2 pl-3 text-right font-semibold">Contactos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft">
              {m.top_listings.map((l) => (
                <tr key={l.id}>
                  <td className="py-2">
                    <Link href={`/admin/publicaciones/${l.id}`} className="font-semibold text-navy hover:text-turquoise hover:underline">
                      {l.title}
                    </Link>
                  </td>
                  <td className="py-2 text-right tabular-nums">{nf.format(l.views)}</td>
                  <td className="py-2 pl-3 text-right tabular-nums">{nf.format(l.contacts)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <BarList title="Destinos con más visitas" items={m.destinations} empty="Sin visitas todavía." />
        <BarList title="Categorías con más interés" items={m.categories} empty="Sin visitas todavía." />
        <BarList title="Cómo contactan" items={m.channels} empty="Nadie tocó un botón de contacto todavía." />
        <BarList title="De dónde llegan" items={m.origins} empty="Sin visitas todavía." />
      </div>
    </section>
  );
}
