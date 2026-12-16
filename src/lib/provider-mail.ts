import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";

// El mail de contacto del negocio es opcional: si no lo cargó, se usa el de su cuenta.
export async function resolveProviderEmail(
  supabase: ReturnType<typeof createAdminClient>,
  provider: { email?: string | null; owner_id?: string | null } | null | undefined,
): Promise<string | null> {
  const contact = provider?.email?.trim();
  if (contact) return contact;
  if (!provider?.owner_id) return null;
  const { data: owner } = await supabase.auth.admin.getUserById(provider.owner_id);
  return owner.user?.email ?? null;
}
