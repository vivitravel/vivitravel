import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";

export async function createClient() {
  const cookieStore = await cookies();
  // La sesión de Supabase compara su vencimiento con la hora actual: eso no puede entrar
  // al armado previo de la página. Durante un pedido real (y dentro de una caché) resuelve al instante.
  await io();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Se llama desde un Server Component: el proxy refresca la sesión.
          }
        },
      },
    },
  );
}
