"use client";

// Marca o desmarca todas las casillas de su tabla (solo las filas que se ven).
export function SelectAll() {
  return (
    <input
      type="checkbox"
      aria-label="Marcar todas"
      className="h-4 w-4 accent-turquoise"
      onChange={(e) => {
        e.target
          .closest("table")
          ?.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name="ids"]')
          .forEach((c) => (c.checked = e.target.checked));
      }}
    />
  );
}
