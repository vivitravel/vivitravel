export const instant = false;
import type { Metadata } from "next";
import { connection } from "next/server";
import { requireAdminClient } from "@/lib/admin-guard";
import { createClient } from "@/lib/supabase/server";
import { Pagination } from "@/components/Pagination";
import { paginate } from "@/lib/paginate";
import { SearchBar } from "../SearchBar";
import { fetchAll, listHref, matches, searchQuery } from "../search";
import { getAccountEmails } from "../prestadores/account-emails";
import { UsersList, type AdminUser } from "./UsersList";

export const metadata: Metadata = { title: "Usuarios — Admin" };

// Los que se muestran de una vez; el resto se encuentra con el buscador.
const PAGE_SIZE = 50;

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

type Props = { searchParams: Promise<{ q?: string; pagina?: string }> };

export default async function UsuariosPage({ searchParams }: Props) {
  await connection();
  const sp = await searchParams;
  const q = searchQuery(sp.q);
  const all = await getUsers();
  const users = q ? all.filter((u) => matches(q, [u.name, u.email])) : all;
  const { items: shown, page, pages } = paginate(users, sp.pagina, PAGE_SIZE);
  const { data: { user } } = await (await createClient()).auth.getUser();

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-navy">Usuarios</h2>

      <SearchBar path="/admin/usuarios" q={q} placeholder="Buscar por nombre o mail" />

      <p role="status" className="text-sm text-muted">
        {users.length} {users.length === 1 ? "usuario" : "usuarios"}
        {q && ` para “${q}”`}
        {pages > 1 && ` · página ${page} de ${pages}`}
      </p>

      {users.length === 0 ? (
        <p className="break-words rounded-card border border-dashed border-border-soft p-10 text-center text-muted">
          {q ? `No encontramos ningún usuario para “${q}”.` : "Todavía no hay usuarios."}
        </p>
      ) : (
        <UsersList users={shown} currentUserId={user?.id ?? ""} />
      )}

      <Pagination current={page} total={pages} hrefFor={(n) => listHref("/admin/usuarios", { q, pagina: n > 1 ? String(n) : undefined })} />
    </div>
  );
}
