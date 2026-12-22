"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Menu } from "lucide-react";

// Menú de celular. Es un <details> (abre aunque todavía no haya cargado el JavaScript)
// que además se cierra al elegir una opción, al tocar afuera, con Escape o al volver atrás.
export function MobileMenu({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = () => ref.current?.removeAttribute("open");
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("popstate", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("popstate", close);
    };
  }, []);

  return (
    <details ref={ref} className={`relative ${wide ? "2xl:hidden" : "xl:hidden"}`}>
      <summary
        aria-label="Abrir menú"
        className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg border border-border-soft"
      >
        <Menu size={20} />
      </summary>
      <nav
        aria-label="Principal (móvil)"
        onClick={(e) => {
          if ((e.target as Element).closest("a")) ref.current?.removeAttribute("open");
        }}
        className="menu-in absolute right-0 mt-2 flex w-56 flex-col rounded-xl border border-border-soft bg-white p-2 shadow-lg"
      >
        {children}
      </nav>
    </details>
  );
}
