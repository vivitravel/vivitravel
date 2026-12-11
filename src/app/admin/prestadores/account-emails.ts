import "server-only";
import type { requireAdminClient } from "@/lib/admin-guard";

/** Mail con el que cada persona entra al sitio. Está en Auth, no en las tablas. */
export async function getAccountEmails(supabase: Awaited<ReturnType<typeof requireAdminClient>>) {
  const emails = new Map<string, string>();
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`No pudimos cargar los mails: ${error.message}`);
    for (const u of data.users) if (u.email) emails.set(u.id, u.email);
    if (data.users.length < 1000) return emails;
  }
}
