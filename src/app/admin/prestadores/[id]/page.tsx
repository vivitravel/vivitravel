export const instant = false;

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { requireAdminClient } from "@/lib/admin-guard";
import type { SubscriptionRow } from "@/lib/subscription-format";
import { CurrentPlan, PaymentHistory } from "./PlanViews";
import { AssignPlanForm, EndPlanForm, type PlanOption } from "./PlanForms";

export const metadata: Metadata = { title: "Plan y pagos — Admin" };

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
      .select("id, business_name, province, locality, email, whatsapp, approved")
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
    supabase.from("listings").select("status, needs_review, paused_by_owner").eq("provider_id", id),
  ]);
  if (!provider) notFound();

  const rows = (subs ?? []) as unknown as SubscriptionRow[];
  const current = rows.find((s) => s.status === "active") ?? null;
  const planOptions = (plans ?? []) as PlanOption[];
  const activeListings = (listings ?? []).filter((l) => l.status === "published" || l.status === "in_review").length;
  // Las que pausó el admin o el propio prestador no se reactivan solas al renovar el plan.
  const pausedListings = (listings ?? []).filter((l) => l.status === "paused" && !l.needs_review && !l.paused_by_owner).length;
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
        <h2 className="mt-2 text-xl font-bold text-navy">{provider.business_name}</h2>
        <p className="text-sm text-muted">
          {[provider.locality, provider.province].filter(Boolean).join(", ")}
          {provider.email && ` · ${provider.email}`}
          {provider.whatsapp && ` · ${provider.whatsapp}`}
        </p>
      </div>

      <CurrentPlan current={current} now={now.getTime()} activeListings={activeListings} pausedListings={pausedListings} />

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
