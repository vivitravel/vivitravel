"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Heart, Map, LayoutDashboard, ShieldCheck, Store } from "lucide-react";
import { logout } from "@/app/actions/auth";
import type { CurrentUser } from "@/lib/auth";

export function UserMenu({ user }: { user: CurrentUser }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleLogout() {
    setOpen(false);
    startTransition(() => {
      logout();
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg border border-border-soft px-3 py-1.5 text-sm font-semibold text-navy hover:bg-surface"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-turquoise text-xs font-bold text-white">
          {(user.nombre || user.email || "?")[0].toUpperCase()}
        </span>
        <span className="hidden sm:inline">{user.nombre || user.email.split("@")[0]}</span>
        <span className={`hidden sm:inline rounded-full px-2 py-0.5 text-xs font-bold ${
          user.rol === "prestador" || user.rol === "admin"
            ? "bg-turquoise/15 text-turquoise"
            : "bg-navy/10 text-navy/50"
        }`}>
          {user.rol === "admin" ? "Admin" : user.rol === "prestador" ? "Prestador" : "Viajero"}
        </span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-border-soft bg-white p-1 shadow-lg">
            {user.rol === "viajero" ? (
              <>
                <Link
                  href="/viajero/favoritos"
                  onClick={() => setOpen(false)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-navy hover:bg-surface"
                >
                  <Heart size={14} /> Mis favoritos
                </Link>
                <Link
                  href="/viajero/mi-ruta"
                  onClick={() => setOpen(false)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-navy hover:bg-surface"
                >
                  <Map size={14} /> Mi ruta
                </Link>
                <Link
                  href="/prestador/onboarding"
                  onClick={() => setOpen(false)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-navy hover:bg-surface"
                >
                  <Store size={14} /> Publicá tu negocio
                </Link>
              </>
            ) : user.rol === "admin" ? (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-navy hover:bg-surface"
              >
                <ShieldCheck size={14} /> Administración
              </Link>
            ) : (
              <Link
                href="/prestador"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-navy hover:bg-surface"
              >
                <LayoutDashboard size={14} /> Mi panel
              </Link>
            )}
            <div className="my-1 border-t border-border-soft" />
            <button
              type="button"
              onClick={handleLogout}
              disabled={pending}
              className="w-full rounded-lg px-3 py-2 text-left text-sm text-navy hover:bg-surface disabled:opacity-60"
            >
              {pending ? "Saliendo…" : "Cerrar sesión"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
