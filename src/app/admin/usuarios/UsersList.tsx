import { ChangeRoleForm } from "./ChangeRoleForm";
import { SuspendForm } from "./SuspendForm";

export type AdminUser = {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  created: string;
  suspended: boolean;
};

const ROLES: Record<string, { label: string; cls: string }> = {
  traveler: { label: "Viajero", cls: "bg-surface text-muted" },
  provider: { label: "Prestador", cls: "bg-turquoise/15 text-turquoise" },
  admin: { label: "Admin", cls: "bg-navy text-white" },
};

export function UsersList({ users, currentUserId }: { users: AdminUser[]; currentUserId: string }) {
  return (
    <ul className="space-y-3">
      {users.map((u) => {
        const role = ROLES[u.role] ?? { label: u.role, cls: "bg-surface text-muted" };
        const isSelf = u.id === currentUserId;
        return (
          <li
            key={u.id}
            className={`grid gap-3 rounded-card border bg-white p-4 md:grid-cols-[1fr_auto_13rem] md:items-center ${u.suspended ? "border-red-200" : "border-border-soft"}`}
          >
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-bold text-navy">
                <span className="truncate">{u.name || "Sin nombre"}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${role.cls}`}>{role.label}</span>
                {u.suspended && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">Suspendida</span>}
              </p>
              <p className="break-all text-sm text-muted">{u.email ?? "Sin mail"}</p>
              <p className="text-xs text-muted">Registrado el {u.created}</p>
            </div>
            {/* El propio rol no se cambia, y el de una cuenta suspendida tampoco */}
            {isSelf || u.suspended ? <span /> : <ChangeRoleForm userId={u.id} currentRole={u.role} />}
            <div className="md:justify-self-end">
              {isSelf ? (
                <span className="text-sm text-muted">Tu cuenta</span>
              ) : u.role === "admin" && !u.suspended ? (
                <span className="text-sm text-muted">Para suspenderla, cambiale el rol</span>
              ) : (
                <SuspendForm userId={u.id} name={u.name || u.email || "Esta persona"} suspended={u.suspended} />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
