"use client";

// Marca o desmarca todas las casillas de la lista (las del formulario "bulk").
export function SelectAll() {
  return (
    <input
      type="checkbox"
      aria-label="Marcar todas"
      className="h-4 w-4 accent-turquoise"
      onChange={(e) => {
        document
          .querySelectorAll<HTMLInputElement>('input[type="checkbox"][form="bulk"]')
          .forEach((c) => (c.checked = e.target.checked));
      }}
    />
  );
}
