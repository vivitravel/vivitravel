"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Heart, Map, LayoutDashboard, ShieldCheck, Store } from "lucide-react";
import { logout } from "@/app/actions/auth";
import type { CurrentUser } from "@/lib/auth";

const menuItem = "flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-navy hover:bg-surface";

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
        aria-label={`Mi cuenta: ${user.nombre || user.email}`}
        aria-expanded={open}
        className="flex items-center rounded-full border border-border-soft p-1 hover:bg-surface"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-turquoise text-sm font-bold text-white">
          {(user.nombre || user.email || "?")[0].toUpperCase()}
        </span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="menu-in absolute right-0 z-50 mt-2 w-64 rounded-xl border border-border-soft bg-white p-1 shadow-lg">
            <div className="border-b border-border-soft px-3 py-2.5">
              <p className="break-words text-sm font-bold text-navy">{user.nombre || user.email.split("@")[0]}</p>
              <p className="mt-1 break-all text-xs text-muted">{user.email}</p>
              <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-bold ${
                user.rol === "prestador" || user.rol === "admin"
                  ? "bg-turquoise/15 text-turquoise"
                  : "bg-navy/10 text-navy/50"
              }`}>
                {user.rol === "admin" ? "Admin" : user.rol === "prestador" ? "Prestador" : "Viajero"}
              </span>
            </div>
            {user.rol === "admin" && (
              <Link href="/admin" onClick={() => setOpen(false)} className={menuItem}>
                <ShieldCheck size={14} /> Administración
              </Link>
            )}
            {user.rol === "prestador" && (
              <Link href="/prestador" onClick={() => setOpen(false)} className={menuItem}>
                <LayoutDashboard size={14} /> Mi panel
              </Link>
            )}
            <Link href="/viajero/favoritos" onClick={() => setOpen(false)} className={menuItem}>
              <Heart size={14} /> Mis favoritos
            </Link>
            <Link href="/viajero/mi-ruta" onClick={() => setOpen(false)} className={menuItem}>
              <Map size={14} /> Mi ruta
            </Link>
            {user.rol === "viajero" && (
              <Link href="/prestador/onboarding" onClick={() => setOpen(false)} className={menuItem}>
                <Store size={14} /> Publicá tu negocio
              </Link>
            )}
            <div className="my-1 border-t border-border-soft" />
            <button
              type="button"
              onClick={handleLogout}
              disabled={pending}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-navy hover:bg-surface disabled:opacity-60"
            >
              {pending ? "Saliendo…" : "Cerrar sesión"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
