"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://vivitravel.vercel.app";

export type ResetState = { sent: boolean; error: string | null };

export async function requestPasswordReset(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { sent: false, error: "Escribí un email válido." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${SITE_URL}/auth/confirmar`,
  });

  if (error) {
    console.error("requestPasswordReset:", error.message);
    if (error.status === 429) {
      return { sent: false, error: "Ya pediste el mail hace muy poco. Esperá unos minutos y probá de nuevo." };
    }
    return { sent: false, error: "No pudimos enviar el mail. Probá de nuevo en un rato." };
  }

  // Mismo mensaje exista o no la cuenta, para no revelar quién está registrado.
  return { sent: true, error: null };
}

export async function updatePassword(_prev: string | null, formData: FormData): Promise<string | null> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmar") ?? "");
  if (password.length < 6) return "La contraseña debe tener al menos 6 caracteres.";
  if (password !== confirm) return "Las contraseñas no coinciden.";

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "El link venció. Pedí uno nuevo.";

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("updatePassword:", error.message);
    if (/different from the old/i.test(error.message)) return "La contraseña nueva tiene que ser distinta a la anterior.";
    return "No pudimos cambiar la contraseña. Probá con una más larga.";
  }

  const { data: perfil } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  revalidatePath("/", "layout");
  redirect(perfil?.role === "admin" ? "/admin" : perfil?.role === "provider" ? "/prestador" : "/");
}
