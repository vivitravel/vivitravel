// Pagina una lista que ya está en memoria (las pantallas del admin traen todo y lo muestran de a tandas).
export function paginate<T>(items: T[], pageParam: string | undefined, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const wanted = Number.parseInt(pageParam ?? "", 10);
  const page = Math.min(Math.max(1, Number.isFinite(wanted) ? wanted : 1), pages);
  return { items: items.slice((page - 1) * size, page * size), page, pages };
}
