"use client";

import { useActionState } from "react";
import { setUserRole } from "@/app/actions/admin";
import { Message } from "../CatalogShared";

export function ChangeRoleForm({ userId, currentRole }: { userId: string; currentRole: string }) {
  const [state, action, pending] = useActionState(setUserRole, null);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="user_id" value={userId} />
      <div className="flex gap-2">
        {/* La key hace que el selector refleje el rol guardado después de cada cambio */}
        <select
          key={currentRole}
          name="role"
          aria-label="Rol"
          defaultValue={currentRole}
          className="rounded-lg border border-border-soft bg-white px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-turquoise"
        >
          <option value="traveler">Viajero</option>
          <option value="provider">Prestador</option>
          <option value="admin">Admin</option>
        </select>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg border border-border-soft bg-surface px-2.5 py-1 text-xs font-semibold text-navy hover:bg-border-soft disabled:opacity-50"
        >
          {pending ? "Guardando…" : "Guardar"}
        </button>
      </div>
      <Message state={state} />
    </form>
  );
}
