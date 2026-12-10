import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Única forma en que las páginas de /admin obtienen el cliente con service role (saltea RLS).
 * El chequeo del layout NO alcanza: Next renderiza la página aunque el layout redirija,
 * y su contenido viaja igual en la respuesta. Por eso cada página verifica antes de consultar.
 */
export async function requireAdminClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: perfil } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (perfil?.role !== "admin") redirect("/");

  return createAdminClient();
}
