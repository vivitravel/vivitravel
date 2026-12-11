export const instant = false;
import type { Metadata } from "next";
import { connection } from "next/server";
import { requireAdminClient } from "@/lib/admin-guard";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "../SearchBar";
import { fetchAll, matches, searchQuery } from "../search";
import { getAccountEmails } from "../prestadores/account-emails";
import { UsersList, type AdminUser } from "./UsersList";

export const metadata: Metadata = { title: "Usuarios — Admin" };

// Los que se muestran de una vez; el resto se encuentra con el buscador.
const SHOWN = 200;

async function getUsers(): Promise<AdminUser[]> {
  const supabase = await requireAdminClient();
  const [profiles, emails] = await Promise.all([
    fetchAll((from, to) =>
      supabase
        .from("profiles")
        .select("id, full_name, role, created_at, suspended_at")
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    ),
    // El mail está en Auth, no en profiles
    getAccountEmails(supabase),
  ]);

  return profiles.map((p) => ({
    id: p.id,
    name: p.full_name,
    email: emails.get(p.id) ?? null,
    role: p.role,
    created: new Date(p.created_at).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" }),
    suspended: !!p.suspended_at,
  }));
}

type Props = { searchParams: Promise<{ q?: string }> };

export default async function UsuariosPage({ searchParams }: Props) {
  await connection();
  const q = searchQuery((await searchParams).q);
  const all = await getUsers();
  const users = q ? all.filter((u) => matches(q, [u.name, u.email])) : all;
  const { data: { user } } = await (await createClient()).auth.getUser();

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-navy">Usuarios</h2>

      <SearchBar path="/admin/usuarios" q={q} placeholder="Buscar por nombre o mail" />

      <p role="status" className="text-sm text-muted">
        {users.length} {users.length === 1 ? "usuario" : "usuarios"}
        {q && ` para “${q}”`}
        {users.length > SHOWN && `. Se muestran los ${SHOWN} más nuevos: usá el buscador para encontrar al resto.`}
      </p>

      {users.length === 0 ? (
        <p className="break-words rounded-card border border-dashed border-border-soft p-10 text-center text-muted">
          {q ? `No encontramos ningún usuario para “${q}”.` : "Todavía no hay usuarios."}
        </p>
      ) : (
        <UsersList users={users.slice(0, SHOWN)} currentUserId={user?.id ?? ""} />
      )}
    </div>
  );
}
