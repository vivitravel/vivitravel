export const instant = false;

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { requireAdminClient } from "@/lib/admin-guard";
import { approveProvider } from "@/app/actions/admin";
import { fmtDate, type SubscriptionRow } from "@/lib/subscription-format";
import { CurrentPlan, PaymentHistory } from "./PlanViews";
import { AssignPlanForm, EndPlanForm, type PlanOption } from "./PlanForms";
import { ContactList, ListingLinks } from "../ProviderData";

export const metadata: Metadata = { title: "Prestador — Admin" };

type Params = Promise<{ id: string }>;

export default function ProviderPlanPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Cargando…</p>}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Params }) {
  await connection();
  const { id } = await params;
  const supabase = await requireAdminClient();

  const [{ data: provider }, { data: subs }, { data: plans }, { data: listings }] = await Promise.all([
    supabase
      .from("providers")
      .select("id, owner_id, business_name, description, province, locality, phone, whatsapp, email, website, instagram, facebook, approved, created_at, profiles(full_name)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("subscriptions")
      .select("id, status, starts_at, expires_at, created_at, amount_ars, paid_at, payment_method, payment_reference, notes, plan_id, plans(name, max_listings, max_photos_per_listing)")
      .eq("provider_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("plans")
      .select("id, name, reference_price_ars, is_free, trial_days, max_listings, max_photos_per_listing")
      .eq("active", true)
      .order("sort_order"),
    supabase
      .from("listings")
      .select("id, title, status, address, locality, needs_review, paused_by_owner")
      .eq("provider_id", id)
      .order("created_at", { ascending: false }),
  ]);
  if (!provider) notFound();
  // El mail de la cuenta está en Auth: se lee solo en el servidor, ya verificado que es el admin.
  const { data: owner } = await supabase.auth.admin.getUserById(provider.owner_id);
  const ownerName = (provider.profiles as unknown as { full_name: string | null } | null)?.full_name;

  const rows = (subs ?? []) as unknown as SubscriptionRow[];
  const current = rows.find((s) => s.status === "active") ?? null;
  const planOptions = (plans ?? []) as PlanOption[];
  const activeListings = (listings ?? []).filter((l) => l.status === "published" || l.status === "in_review").length;
  // Las que pausó el admin o el propio prestador no se reactivan solas al renovar el plan.
  const pausedListings = (listings ?? []).filter((l) => l.status === "paused" && !l.needs_review && !l.paused_by_owner).length;
  const allPaused = (listings ?? []).filter((l) => l.status === "paused").length;
  const defaultPlan =
    planOptions.find((p) => p.id === current?.plan_id && !p.is_free) ?? planOptions.find((p) => !p.is_free) ?? planOptions[0];

  const now = new Date();
  const today = now.toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/prestadores" className="inline-flex items-center gap-1 text-sm font-semibold text-turquoise hover:underline">
          <ArrowLeft size={14} aria-hidden /> Prestadores
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h2 className="break-words text-xl font-bold text-navy">{provider.business_name}</h2>
          {provider.approved ? (
            <span className="rounded-full bg-turquoise/15 px-3 py-1 text-xs font-semibold text-turquoise">Aprobado</span>
          ) : (
            <>
              <span className="rounded-full bg-orange/15 px-3 py-1 text-xs font-semibold text-orange">Pendiente de aprobación</span>
              <form action={approveProvider.bind(null, provider.id)}>
                <button type="submit" className="rounded-lg bg-turquoise px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90">
                  Aprobar
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      <section className="space-y-4 rounded-card border border-border-soft bg-white p-5">
        <h3 className="font-bold text-navy">Datos del prestador</h3>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {[
            ["Titular de la cuenta", ownerName || "Sin nombre"],
            ["Fecha de alta", fmtDate(provider.created_at)],
            ["Ubicación", [provider.locality, provider.province].filter(Boolean).join(", ") || "Sin cargar"],
          ].map(([term, value]) => (
            <div key={term} className="min-w-0">
              <dt className="text-xs text-muted">{term}</dt>
              <dd className="break-words font-semibold text-navy">{value}</dd>
            </div>
          ))}
        </dl>
        <div>
          <p className="text-xs text-muted">Descripción</p>
          <p className="whitespace-pre-line break-words text-sm text-navy">{provider.description || "Sin descripción."}</p>
        </div>
        <ContactList provider={provider} accountEmail={owner.user?.email ?? null} />
      </section>

      <section className="space-y-3 rounded-card border border-border-soft bg-white p-5">
        <h3 className="font-bold text-navy">Publicaciones ({listings?.length ?? 0})</h3>
        <ListingLinks listings={listings ?? []} />
      </section>

      <CurrentPlan current={current} now={now.getTime()} activeListings={activeListings} pausedListings={pausedListings} allPaused={allPaused} />

      {defaultPlan && (
        <AssignPlanForm
          providerId={provider.id}
          plans={planOptions}
          defaultPlanId={defaultPlan.id}
          pausedListings={pausedListings}
          today={today}
        />
      )}

      <PaymentHistory rows={rows} />

      <EndPlanForm providerId={provider.id} hasPlan={!!current} />
    </div>
  );
}
