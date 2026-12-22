import "server-only";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveProviderEmail } from "@/lib/provider-mail";
import {
  sendAdminNewListingEmail,
  sendAdminNewProviderEmail,
  sendListingReceivedEmail,
  sendPlanActivatedEmail,
} from "@/lib/email";

// Avisos por mail de las altas nuevas. Salen después de responderle a la persona
// (after) y un mail que falla se anota en el log pero nunca rompe el alta.

type Provider = { business_name: string | null; email: string | null; owner_id: string | null };

function run(label: string, job: () => Promise<unknown>) {
  after(async () => {
    try {
      await job();
    } catch (e) {
      console.error(`notify ${label}:`, e);
    }
  });
}

// Un envío de Resend que falla no tira error: devuelve { error }. Se anota igual.
async function deliver(label: string, send: Promise<{ error: { message: string } | null }>) {
  const { error } = await send;
  if (error) console.error(`notify ${label}:`, error.message);
}

// A dónde van los avisos para el equipo: el mail de avisos que se carga en Admin → Sitio
// y, si no hay, el mail de contacto del sitio.
async function adminRecipient(supabase: ReturnType<typeof createAdminClient>) {
  const { data } = await supabase
    .from("site_settings")
    .select("key, value")
    .in("key", ["admin_notify_email", "contact_email"]);
  const map = Object.fromEntries((data ?? []).map((r) => [r.key, typeof r.value === "string" ? r.value.trim() : ""]));
  return map.admin_notify_email || map.contact_email || null;
}

const place = (locality?: string | null, province?: string | null) =>
  [locality, province].filter(Boolean).join(", ") || null;

/** Una propuesta pasó a "en revisión": avisa al equipo y confirma al prestador. */
export function notifyListingInReview(listingId: string) {
  run("listing-in-review", async () => {
    const supabase = createAdminClient();
    const { data: listing } = await supabase
      .from("listings")
      .select("title, locality, province, providers(business_name, email, owner_id)")
      .eq("id", listingId)
      .maybeSingle();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const provider = listing ? ((listing as any).providers as Provider | null) : null;
    if (!listing || !provider) return;

    const admin = await adminRecipient(supabase);
    const own = await resolveProviderEmail(supabase, provider);
    await Promise.all([
      admin
        ? deliver(
            "admin-listing",
            sendAdminNewListingEmail({
              to: admin,
              listingTitle: listing.title,
              providerName: provider.business_name ?? "Un prestador",
              location: place(listing.locality, listing.province),
            }),
          )
        : Promise.resolve(),
      own ? deliver("provider-listing", sendListingReceivedEmail({ to: own, listingTitle: listing.title })) : Promise.resolve(),
    ]);
  });
}

/** Se creó un perfil de prestador nuevo: avisa al equipo. */
export function notifyNewProvider(ownerId: string) {
  run("new-provider", async () => {
    const supabase = createAdminClient();
    const { data: provider } = await supabase
      .from("providers")
      .select("business_name, email, owner_id, locality, province, whatsapp, phone")
      .eq("owner_id", ownerId)
      .maybeSingle();
    if (!provider) return;
    const admin = await adminRecipient(supabase);
    if (!admin) return;
    const contact = provider.email || (await resolveProviderEmail(supabase, provider)) || provider.whatsapp || provider.phone;
    await deliver(
      "admin-provider",
      sendAdminNewProviderEmail({
        to: admin,
        businessName: provider.business_name ?? "Sin nombre",
        location: place(provider.locality, provider.province),
        contact: contact ?? null,
      }),
    );
  });
}

/** El administrador activó o renovó un plan: avisa al prestador. */
export function notifyPlanActivated(providerId: string, planId: string, expiresAt: string) {
  run("plan-activated", async () => {
    const supabase = createAdminClient();
    const [{ data: provider }, { data: plan }] = await Promise.all([
      supabase.from("providers").select("business_name, email, owner_id").eq("id", providerId).maybeSingle(),
      supabase.from("plans").select("name").eq("id", planId).maybeSingle(),
    ]);
    if (!provider || !plan) return;
    const to = await resolveProviderEmail(supabase, provider);
    if (!to) return;
    await deliver(
      "provider-plan",
      sendPlanActivatedEmail({
        to,
        providerName: provider.business_name ?? "",
        planName: plan.name,
        expiresAt: new Date(expiresAt),
      }),
    );
  });
}
