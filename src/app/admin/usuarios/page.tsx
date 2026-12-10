export const instant = false;
import type { Metadata } from "next";
import { connection } from "next/server";
import { requireAdminClient } from "@/lib/admin-guard";
import { createClient } from "@/lib/supabase/server";
import { UsersList, type AdminUser } from "./UsersList";

export const metadata: Metadata = { title: "Usuarios — Admin" };

async function getUsers(): Promise<AdminUser[]> {
  const supabase = await requireAdminClient();
  const [{ data: profiles, error }, { data: auth, error: authError }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, role, created_at, suspended_at")
      .order("created_at", { ascending: false })
      .limit(200),
    // El mail está en Auth, no en profiles
    supabase.auth.admin.listUsers({ perPage: 1000 }),
  ]);
  if (error || authError) throw new Error(`No pudimos cargar los usuarios: ${(error ?? authError)!.message}`);
  const emails = new Map((auth?.users ?? []).map((u) => [u.id, u.email ?? null]));

  return (profiles ?? []).map((p) => ({
    id: p.id,
    name: p.full_name,
    email: emails.get(p.id) ?? null,
    role: p.role,
    created: new Date(p.created_at).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" }),
    suspended: !!p.suspended_at,
  }));
}

export default async function UsuariosPage() {
  await connection();
  const users = await getUsers();
  const { data: { user } } = await (await createClient()).auth.getUser();

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-navy">Usuarios</h2>
      <UsersList users={users} currentUserId={user?.id ?? ""} />
    </div>
  );
}
