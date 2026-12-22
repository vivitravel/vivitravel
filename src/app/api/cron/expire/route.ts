import { createAdminClient } from "@/lib/supabase/admin";
import { sendExpiryWarningEmail } from "@/lib/email";
import { resolveProviderEmail } from "@/lib/provider-mail";

const WARN_DAYS = 7;

// Vercel Cron llama a este endpoint cada día a las 3am UTC.
// Requiere la variable CRON_SECRET en Vercel y en .env.local para pruebas.
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();

  // Vencimientos
  const { error } = await supabase.rpc("expire_subscriptions");
  if (error) {
    console.error("[cron/expire]", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }

  // Avisos: planes activos que vencen en los próximos 7 días y todavía no se avisaron.
  // Si el mail falla un día, se reintenta al siguiente (no queda marcado como avisado).
  const now = new Date();
  const limit = new Date(now.getTime() + WARN_DAYS * 24 * 60 * 60 * 1000);

  const { data: expiring, error: expiringError } = await supabase
    .from("subscriptions")
    .select(`
      id,
      expires_at,
      plans ( name ),
      providers ( business_name, email, owner_id )
    `)
    .eq("status", "active")
    .is("expiry_warned_at", null)
    .gt("expires_at", now.toISOString())
    .lte("expires_at", limit.toISOString());
  if (expiringError) {
    console.error("[cron/expire] avisos:", expiringError.message);
    return Response.json({ error: expiringError.message }, { status: 500 });
  }

  let warned = 0;
  let failed = 0;
  let withoutEmail = 0;
  for (const sub of expiring ?? []) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const provider = (sub as any).providers;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const plan = (sub as any).plans;
    const to = await resolveProviderEmail(supabase, provider);
    if (!to) {
      withoutEmail++;
      continue;
    }
    // Se reclama la fila antes de mandar: si el cron corre dos veces a la vez, solo una la manda.
    const { data: claimed } = await supabase
      .from("subscriptions")
      .update({ expiry_warned_at: new Date().toISOString() })
      .eq("id", sub.id)
      .is("expiry_warned_at", null)
      .select("id");
    if (!claimed?.length) continue;
    try {
      const { error: sendError } = await sendExpiryWarningEmail({
        to,
        providerName: provider?.business_name ?? "Prestador",
        planName: plan?.name ?? "tu plan",
        expiresAt: new Date(sub.expires_at),
      });
      if (sendError) throw new Error(sendError.message);
    } catch (e) {
      console.error("[cron/expire] no se pudo avisar:", e);
      failed++;
      // Se libera para reintentar mañana.
      await supabase.from("subscriptions").update({ expiry_warned_at: null }).eq("id", sub.id);
      continue;
    }
    warned++;
  }

  return Response.json({ ok: true, ran_at: now.toISOString(), warned, failed, withoutEmail });
}
