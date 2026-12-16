import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|chatgpt|perplexity|claude|bytespider/i;
const DETAIL = /^\/(publicacion|destinos)\/([^/]+)\/?$/;

// A los buscadores se les responde un 404 de verdad cuando la publicación o el destino no existe.
// (A las personas se les muestra la página de "no encontrado" mientras carga; los buscadores
// necesitan el código 404 desde el primer byte). Si algo falla, no se bloquea nada.
async function missingForBots(request: NextRequest, url: string, key: string) {
  const match = DETAIL.exec(request.nextUrl.pathname);
  if (!match || !BOT.test(request.headers.get("user-agent") ?? "")) return false;
  const [, section, slug] = match;
  const table = section === "publicacion" ? "listings" : "destinations";
  const extra = section === "publicacion" ? "&status=eq.published" : "";
  try {
    const res = await fetch(`${url}/rest/v1/${table}?select=id&slug=eq.${encodeURIComponent(decodeURIComponent(slug))}${extra}&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return false;
    const rows = await res.json();
    return Array.isArray(rows) && rows.length === 0;
  } catch {
    return false;
  }
}

// Refresca la sesión de Supabase en cada request.
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.next({ request });

  if (await missingForBots(request, url, key)) {
    return NextResponse.rewrite(new URL("/no-encontrado", request.url), { status: 404 });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
