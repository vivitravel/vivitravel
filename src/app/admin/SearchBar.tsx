"use client";

import Form from "next/form";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { Search } from "lucide-react";
import { listHref } from "./search";

type Props = {
  path: string;
  q: string;
  placeholder: string;
  /** Filtros activos que la búsqueda tiene que conservar. */
  params?: Record<string, string | undefined>;
};

export function SearchBar({ path, q, placeholder, params = {} }: Props) {
  const input = useRef<HTMLInputElement>(null);

  // Next conserva la pantalla al navegar: al salir, la casilla vuelve a lo que se buscó acá.
  useLayoutEffect(() => {
    const el = input.current;
    return () => {
      if (el) el.value = el.defaultValue;
    };
  }, [q]);

  return (
    <Form action={path} role="search" className="flex flex-wrap items-center gap-2">
      {Object.entries(params).map(([name, value]) =>
        value ? <input key={`${name}-${value}`} type="hidden" name={name} value={value} /> : null,
      )}
      <div className="relative min-w-0 flex-1 basis-52">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <input
          key={q}
          ref={input}
          type="search"
          name="q"
          defaultValue={q}
          maxLength={80}
          aria-label={placeholder}
          placeholder={placeholder}
          className="w-full rounded-xl border border-border-soft bg-white py-2 pl-9 pr-3 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-turquoise"
        />
      </div>
      <button type="submit" className="rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
        Buscar
      </button>
      {q && (
        <Link href={listHref(path, params)} className="text-sm font-semibold text-turquoise hover:underline">
          Borrar búsqueda
        </Link>
      )}
    </Form>
  );
}
