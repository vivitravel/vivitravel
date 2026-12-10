// A dónde volver después de iniciar sesión (?next=/publicacion/x).
// Solo se aceptan rutas de este sitio, para que nadie pueda armar un link de login
// que termine mandando a la persona a otra página.
export function safeNext(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/")) return null;
  // El navegador toma "//otro.com" y "/\otro.com" como otro sitio, e ignora tabs y saltos de línea
  if (/[\\\u0000-\u001f]/.test(value)) return null;

  const base = "https://sitio.invalid";
  // Con valores mal armados ("//", "//[") el parser tira error en vez de devolver una URL
  if (!URL.canParse(value, base)) return null;
  const url = new URL(value, base);
  if (url.origin !== base || url.pathname.startsWith("//")) return null;
  return url.pathname + url.search + url.hash;
}

/** Agrega ?next=... a un link de login o registro, si la ruta es válida. */
export function withNext(href: string, next: unknown): string {
  const path = safeNext(next);
  if (!path) return href;
  return `${href}${href.includes("?") ? "&" : "?"}next=${encodeURIComponent(path)}`;
}
