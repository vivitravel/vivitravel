export const instant = false;

import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getMyProvider } from "@/lib/provider-data";
import { createClient } from "@/lib/supabase/server";
import { getSiteSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { PaymentHistory } from "@/app/admin/prestadores/[id]/PlanViews";
import type { SubscriptionRow } from "@/lib/subscription-format";
import { PaymentOptions, type PayablePlan } from "./PaymentOptions";

export const metadata: Metadata = { title: "Mi plan | Portal del prestador" };

export default async function PlanPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const provider = await getMyProvider();
  if (!provider) redirect("/prestador/onboarding");

  const supabase = await createClient();
  const settings = await getSiteSettings();
  const contactHref = settings.whatsapp_number
    ? whatsappLink(settings.whatsapp_number, "Hola VIVITRAVELS, quiero consultar cómo pagar mi plan.")
    : null;
  const [{ data: sub }, { data: history }, { data: payable }] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("status, starts_at, expires_at, plan_id, plans(name, reference_price_ars, max_listings, max_photos_per_listing, max_videos_per_listing, includes_featured, includes_advisory)")
      .eq("provider_id", provider.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("subscriptions")
      // Sin "notes": es la nota interna del administrador
      .select("id, status, starts_at, expires_at, created_at, amount_ars, paid_at, payment_method, payment_reference, plan_id, plans(name, max_listings, max_photos_per_listing)")
      .eq("provider_id", provider.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("plans")
      .select("id, name, reference_price_ars, max_listings, max_photos_per_listing, payment_url")
      .eq("active", true)
      .eq("is_free", false)
      .order("sort_order"),
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const plan = (sub as any)?.plans ?? null;
  const expires = sub?.expires_at ? new Date(sub.expires_at).toLocaleDateString("es-AR") : null;

  return (
    <div className="max-w-2xl space-y-8">
      <div>
      <h2 className="mb-5 text-xl font-bold text-navy">Mi plan</h2>

      {plan ? (
        <div className="rounded-card border border-border-soft bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-2xl font-bold text-navy">{plan.name}</span>
            <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700">Activo</span>
          </div>

          <dl className="space-y-2 text-sm">
            <div className="flex justify-between border-b border-border-soft py-2">
              <dt className="text-muted">Publicaciones activas</dt>
              <dd className="font-semibold text-navy">hasta {plan.max_listings}</dd>
            </div>
            <div className="flex justify-between border-b border-border-soft py-2">
              <dt className="text-muted">Fotos por publicación</dt>
              <dd className="font-semibold text-navy">hasta {plan.max_photos_per_listing}</dd>
            </div>
            <div className="flex justify-between border-b border-border-soft py-2">
              <dt className="text-muted">Videos por publicación</dt>
              <dd className="font-semibold text-navy">{plan.max_videos_per_listing > 0 ? `hasta ${plan.max_videos_per_listing}` : "No incluido"}</dd>
            </div>
            {plan.includes_featured && (
              <div className="flex justify-between border-b border-border-soft py-2">
                <dt className="text-muted">Destacado en home</dt>
                <dd className="font-semibold text-navy">✓</dd>
              </div>
            )}
            {plan.includes_advisory && (
              <div className="flex justify-between border-b border-border-soft py-2">
                <dt className="text-muted">Asesoramiento</dt>
                <dd className="font-semibold text-navy">✓</dd>
              </div>
            )}
            {expires && (
              <div className="flex justify-between py-2">
                <dt className="text-muted">Vencimiento</dt>
                <dd className="font-semibold text-navy">{expires}</dd>
              </div>
            )}
          </dl>
        </div>
      ) : (
        <div className="rounded-card border border-dashed border-border-soft p-10 text-center">
          <p className="mb-4 text-muted">No tenés un plan activo.</p>
          <p className="text-sm text-muted">Elegí un plan abajo para volver a publicar.</p>
        </div>
      )}
      </div>

      <PaymentOptions plans={(payable ?? []) as PayablePlan[]} currentPlanId={sub?.plan_id ?? null} contactHref={contactHref} />
      <PaymentHistory rows={(history ?? []) as unknown as SubscriptionRow[]} />
    </div>
  );
}
