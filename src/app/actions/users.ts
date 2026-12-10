"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/app/actions/subscriptions";

export async function setUserSuspended(_prev: FormState, formData: FormData): Promise<FormState> {
  // Con la sesión del usuario: la función de la base verifica que sea administrador.
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Tu sesión venció. Volvé a ingresar." };

  const userId = String(formData.get("user_id") ?? "");
  const suspend = formData.get("suspend") === "1";
  const { data, error } = await supabase.rpc("admin_set_user_suspended", { p_user: userId, p_suspended: suspend });
  if (error) {
    console.error("setUserSuspended:", error.message);
    const known = /No podés|Primero quitale|Solo el administrador/.test(error.message);
    return { ok: false, message: known ? error.message : "No pudimos cambiar el estado de la cuenta." };
  }

  revalidatePath("/admin/usuarios");
  revalidatePath("/", "layout");
  if (!suspend) return { ok: true, message: "Cuenta reactivada. Sus publicaciones siguen pausadas: reactivalas desde Publicaciones." };
  const paused = (data as { paused: number }).paused;
  return { ok: true, message: paused ? `Cuenta suspendida. Publicaciones pausadas: ${paused}.` : "Cuenta suspendida." };
}
