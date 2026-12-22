export const instant = false;
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { expiryInfo, fmtDate, TONE_CLASS } from "@/lib/subscription-format";
import { requireAdminClient } from "@/lib/admin-guard";
import { approveProvider } from "@/app/actions/admin";
import { Pagination } from "@/components/Pagination";
import { paginate } from "@/lib/paginate";
import { SearchBar } from "../SearchBar";
import { fetchAll, listHref, matches, searchQuery } from "../search";
import { getAccountEmails } from "./account-emails";
import { ContactList, ListingLinks, type ProviderContact, type ProviderListing } from "./ProviderData";

export const metadata: Metadata = { title: "Prestadores — Admin" };

const PATH = "/admin/prestadores";
const LISTINGS_SHOWN = 3;

type ProviderRow = ProviderContact & {
  id: string;
  owner_id: string;
  business_name: string;
  description: string | null;
  province: string | null;
  locality: string | null;
  approved: boolean;
  created_at: string;
  profiles: { full_name: string | null } | null;
  subscriptions: { status: string; expires_at: string | null; plans: { name: string } | null }[];
  listings: ProviderListing[];
};

async function getProviders(aprobados: string | undefined, q: string) {
  const supabase = await requireAdminClient();
  const [rows, emails] = await Promise.all([
    fetchAll((from, to) => {
      let query = supabase
        .from("providers")
        .select(`id, owner_id, business_name, description, province, locality, approved, created_at,
                 phone, whatsapp, email, website, instagram, facebook,
                 profiles!inner(full_name),
                 subscriptions(status, expires_at, plans(name)),
                 listings(id, title, status, address, locality)`)
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to);
      if (aprobados === "false") query = query.eq("approved", false);
      if (aprobados === "true") query = query.eq("approved", true);
      return query;
    }),
    getAccountEmails(supabase),
  ]);

  const providers = (rows as unknown as ProviderRow[]).map((p) => ({ ...p, accountEmail: emails.get(p.owner_id) ?? null }));
  if (!q) return providers;
  return providers.filter((p) =>
    matches(q, [p.business_name, p.profiles?.full_name, p.email, p.accountEmail], [p.phone, p.whatsapp]),
  );
}

type Props = { searchParams: Promise<{ aprobados?: string; q?: string; pagina?: string }> };

export default async function PrestadoresPage({ searchParams }: Props) {
  await connection();
  const params = await searchParams;
  const { aprobados } = params;
  const q = searchQuery(params.q);
  const providers = await getProviders(aprobados, q);
  const now = new Date().getTime();
  const count = providers.length;
  const { items: shown, page, pages } = paginate(providers, params.pagina, 25);

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-navy">Prestadores</h2>

      <SearchBar path={PATH} q={q} params={{ aprobados }} placeholder="Buscar por negocio, mail o teléfono" />

      <div className="flex flex-wrap gap-2">
        {[
          { label: "Todos", v: undefined },
          { label: "Pendientes de aprobación", v: "false" },
          { label: "Aprobados", v: "true" },
        ].map((t) => (
          <Link
            key={t.label}
            href={listHref(PATH, { aprobados: t.v, q })}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              aprobados === t.v
                ? "bg-navy text-white"
                : "border border-border-soft text-navy hover:bg-surface"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <p role="status" className="text-sm text-muted">
        {count} {count === 1 ? "prestador" : "prestadores"}
        {q && ` para “${q}”`}
        {pages > 1 && ` · página ${page} de ${pages}`}
      </p>

      {count === 0 ? (
        <div className="rounded-card border border-dashed border-border-soft p-10 text-center text-muted">
          <p className="break-words">
            {q ? `No encontramos ningún prestador para “${q}”${aprobados ? " con este filtro" : ""}.` : "No hay prestadores con este filtro."}
          </p>
          {q && aprobados && (
            <Link href={listHref(PATH, { q })} className="mt-2 inline-block text-sm font-semibold text-turquoise hover:underline">
              Buscar en todos
            </Link>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((p) => {
            const activeSub = p.subscriptions.find((s) => s.status === "active");
            const expiry = activeSub?.expires_at ? expiryInfo(activeSub.expires_at, now) : null;
            const place = [p.locality, p.province].filter(Boolean).join(", ");
            const hidden = p.listings.length - LISTINGS_SHOWN;
            return (
              <li key={p.id} className="space-y-3 rounded-card border border-border-soft bg-white p-4">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-bold text-navy">
                    <Link href={`${PATH}/${p.id}`} className="break-words hover:text-turquoise hover:underline">
                      {p.business_name}
                    </Link>
                    {p.approved ? (
                      <span className="rounded-full bg-turquoise/15 px-2 py-0.5 text-xs font-semibold text-turquoise">Aprobado</span>
                    ) : (
                      <span className="rounded-full bg-orange/15 px-2 py-0.5 text-xs font-semibold text-orange">Pendiente</span>
                    )}
                  </p>
                  <p className="text-xs text-muted">
                    {[p.profiles?.full_name, place, `Alta: ${fmtDate(p.created_at)}`].filter(Boolean).join(" · ")}
                  </p>
                </div>

                {p.description ? (
                  <p className="line-clamp-3 whitespace-pre-line break-words text-sm text-navy">{p.description}</p>
                ) : (
                  <p className="text-sm text-muted">Sin descripción.</p>
                )}

                <ContactList provider={p} accountEmail={p.accountEmail} />

                <div>
                  <p className="mb-1 text-xs text-muted">Publicaciones ({p.listings.length})</p>
                  <ListingLinks listings={p.listings.slice(0, LISTINGS_SHOWN)} />
                  {hidden > 0 && (
                    <Link href={`${PATH}/${p.id}`} className="mt-1 inline-block text-xs font-semibold text-turquoise hover:underline">
                      Ver {hidden} más
                    </Link>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft pt-3">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    {activeSub ? (
                      <>
                        <span className="font-semibold text-navy">Plan {activeSub.plans?.name}</span>
                        {activeSub.expires_at && <span className="text-xs text-muted">Vence: {fmtDate(activeSub.expires_at)}</span>}
                        {expiry && expiry.tone !== "ok" && (
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TONE_CLASS[expiry.tone]}`}>{expiry.label}</span>
                        )}
                      </>
                    ) : (
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TONE_CLASS.bad}`}>Sin plan activo</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`${PATH}/${p.id}`}
                      className="inline-block rounded-lg border border-turquoise px-3 py-1.5 text-xs font-semibold text-turquoise hover:bg-turquoise hover:text-white"
                    >
                      Ver datos y plan
                    </Link>
                    {!p.approved && (
                      <form action={approveProvider.bind(null, p.id)}>
                        <button type="submit" className="rounded-lg bg-turquoise px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90">
                          Aprobar
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Pagination current={page} total={pages} hrefFor={(n) => listHref(PATH, { aprobados, q, pagina: n > 1 ? String(n) : undefined })} />
    </div>
  );
}
