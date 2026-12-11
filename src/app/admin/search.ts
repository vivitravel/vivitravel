// Búsqueda de las listas del panel. Se filtra en el servidor, en memoria: lo que escribe
// el administrador nunca llega a armar un filtro de la base.

export function searchQuery(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 80) : "";
}

const fold = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Todas las palabras tienen que estar, sin importar tildes ni mayúsculas. */
export function matches(
  q: string,
  texts: (string | null | undefined)[],
  phones: (string | null | undefined)[] = [],
) {
  const text = fold(texts.filter(Boolean).join(" "));
  if (fold(q).split(/\s+/).every((word) => text.includes(word))) return true;
  // Los teléfonos se comparan solo por los números: "299 456-7890" encuentra "+54 9 2994567890".
  const digits = q.replace(/\D/g, "");
  return (
    digits.length >= 4 &&
    /^[\d\s()+.-]+$/.test(q) &&
    phones.some((phone) => phone?.replace(/\D/g, "").includes(digits))
  );
}

/** Dirección de una lista con sus filtros; los vacíos no se escriben. */
export function listHref(path: string, params: Record<string, string | undefined>) {
  const query = new URLSearchParams(
    Object.entries(params).filter((e): e is [string, string] => !!e[1]),
  ).toString();
  return query ? `${path}?${query}` : path;
}

/** Trae todas las filas de a tandas (la base devuelve como máximo 1000 por consulta). */
export async function fetchAll<T>(
  getPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
) {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await getPage(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < 1000) return rows;
  }
}
