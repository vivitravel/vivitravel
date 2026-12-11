import "server-only";
import type { requireAdminClient } from "@/lib/admin-guard";
import { fetchAll } from "../search";

type Client = Awaited<ReturnType<typeof requireAdminClient>>;

/** Mail con el que cada persona entra al sitio. Está en Auth, no en las tablas. */
export async function getAccountEmails(supabase: Client) {
  const emails = new Map<string, string>();
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) {
      // Una sola cuenta dañada hace fallar el listado entero: se piden de a una.
      console.error("getAccountEmails:", error.message);
      return getOneByOne(supabase);
    }
    for (const u of data.users) if (u.email) emails.set(u.id, u.email);
    if (data.users.length < 1000) return emails;
  }
}

/** La cuenta que no se pueda leer queda sin mail, pero la pantalla carga igual. */
async function getOneByOne(supabase: Client) {
  const emails = new Map<string, string>();
  const profiles = await fetchAll((from, to) => supabase.from("profiles").select("id").order("id").range(from, to)).catch(
    (e) => {
      console.error("getAccountEmails:", e);
      return [];
    },
  );
  const ids = profiles.map((p) => p.id as string);
  for (let i = 0; i < ids.length; i += 10) {
    await Promise.all(
      ids.slice(i, i + 10).map(async (id) => {
        const { data } = await supabase.auth.admin.getUserById(id);
        if (data?.user?.email) emails.set(id, data.user.email);
      }),
    );
  }
  return emails;
}
