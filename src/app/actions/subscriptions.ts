"use server";

import { revalidatePath, updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { notifyPlanActivated } from "@/lib/notify";

export type FormState = { ok: boolean; message: string } | null;

// Se usa la sesión del usuario (no la service role): las funciones de la base
// verifican con auth.uid() que sea el administrador y registran quién validó.
async function adminSession() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: perfil } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return perfil?.role === "admin" ? supabase : null;
}

const NOT_ADMIN: FormState = { ok: false, message: "Tu sesión no tiene permisos de administrador. Volvé a ingresar." };

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim() || null;
}

function refresh(providerId: string) {
  revalidatePath("/admin/prestadores");
  revalidatePath(`/admin/prestadores/${providerId}`);
  revalidatePath("/prestador", "layout");
  revalidatePath("/", "layout");
}

export async function assignPlan(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminSession();
  if (!supabase) return NOT_ADMIN;

  const providerId = String(formData.get("provider_id") ?? "");
  const planId = String(formData.get("plan_id") ?? "");
  if (!planId) return { ok: false, message: "Elegí un plan." };

  const amountText = text(formData, "amount");
  const amount = amountText === null ? null : Number(amountText);
  if (amount !== null && (!Number.isFinite(amount) || amount < 0)) {
    return { ok: false, message: "El importe tiene que ser un número mayor o igual a cero." };
  }

  const { data, error } = await supabase.rpc("admin_assign_plan", {
    p_provider: providerId,
    p_plan: planId,
    p_months: Number(formData.get("months") ?? 1),
    p_amount: amount,
    p_paid_at: text(formData, "paid_at"),
    p_method: text(formData, "method"),
    p_reference: text(formData, "reference"),
    p_notes: text(formData, "notes"),
    p_reactivate: formData.get("reactivate") === "on",
  });
  if (error) {
    console.error("assignPlan:", error.message);
    return { ok: false, message: "No pudimos activar el plan. Intentá de nuevo." };
  }

  const r = data as { expires_at: string; reactivated: number; over_limit: number };
  const vence = new Date(r.expires_at).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" });
  let message = `Plan activado. Vence el ${vence}.`;
  if (r.reactivated > 0) message += ` Se volvieron a publicar ${r.reactivated} ${r.reactivated === 1 ? "publicación" : "publicaciones"}.`;
  if (r.over_limit > 0) message += ` Atención: tiene ${r.over_limit} publicaciones activas de más para este plan; pausalas desde Publicaciones.`;

  notifyPlanActivated(providerId, planId, r.expires_at);
  refresh(providerId);
  return { ok: true, message };
}

export async function endPlan(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminSession();
  if (!supabase) return NOT_ADMIN;

  const providerId = String(formData.get("provider_id") ?? "");
  const { data, error } = await supabase.rpc("admin_end_plan", { p_provider: providerId });
  if (error) {
    console.error("endPlan:", error.message);
    return { ok: false, message: "No pudimos dar de baja el plan. Intentá de nuevo." };
  }

  const paused = (data as { paused: number }).paused;
  refresh(providerId);
  return { ok: true, message: `Plan dado de baja. Publicaciones pausadas: ${paused}.` };
}

export async function updatePlan(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminSession();
  if (!supabase) return NOT_ADMIN;

  const int = (key: string) => Number(formData.get(key) ?? NaN);
  const price = int("price");
  const maxListings = int("max_listings");
  const maxPhotos = int("max_photos");
  const maxVideos = int("max_videos");
  if ([price, maxListings, maxPhotos, maxVideos].some((n) => !Number.isInteger(n) || n < 0)) {
    return { ok: false, message: "Revisá los números: tienen que ser enteros, sin puntos ni signos." };
  }
  const paymentUrl = text(formData, "payment_url");
  if (paymentUrl && !/^https:\/\//i.test(paymentUrl)) {
    return { ok: false, message: "El link de pago tiene que empezar con https://" };
  }

  const { error } = await supabase
    .from("plans")
    .update({
      reference_price_ars: price,
      max_listings: maxListings,
      max_photos_per_listing: maxPhotos,
      max_videos_per_listing: maxVideos,
      payment_url: paymentUrl,
    })
    .eq("id", String(formData.get("plan_id") ?? ""));
  if (error) {
    console.error("updatePlan:", error.message);
    return { ok: false, message: "No pudimos guardar el plan." };
  }

  updateTag("plans");
  revalidatePath("/admin/planes");
  revalidatePath("/planes");
  revalidatePath("/publicar");
  return { ok: true, message: "Cambios guardados." };
}
