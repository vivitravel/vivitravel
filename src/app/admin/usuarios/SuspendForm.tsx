"use client";

import { useActionState, useState } from "react";
import { setUserSuspended } from "@/app/actions/users";
import { Message } from "../CatalogShared";

export function SuspendForm({ userId, name, suspended }: { userId: string; name: string; suspended: boolean }) {
  const [state, action, pending] = useActionState(setUserSuspended, null);
  const [confirming, setConfirming] = useState(false);

  return (
    <form action={action} onSubmit={() => setConfirming(false)} className="space-y-2">
      <input type="hidden" name="user_id" value={userId} />
      <input type="hidden" name="suspend" value={suspended ? "0" : "1"} />
      {suspended ? (
        <button type="submit" disabled={pending} className="rounded-lg border border-turquoise px-3 py-1.5 text-sm font-semibold text-turquoise disabled:opacity-60">
          {pending ? "Reactivando…" : "Reactivar cuenta"}
        </button>
      ) : confirming ? (
        <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-3">
          <p className="text-sm text-red-800">
            {name} no va a poder ingresar y sus publicaciones se pausan. ¿Confirmás?
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={pending} className="rounded-lg bg-red-700 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60">
              Sí, suspender
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-border-soft bg-white px-3 py-1.5 text-sm font-semibold text-navy">
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} disabled={pending} className="text-sm font-semibold text-red-700 hover:underline disabled:opacity-60">
          {pending ? "Suspendiendo…" : "Suspender"}
        </button>
      )}
      <Message state={state} />
    </form>
  );
}
