import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Destino de los links de los mails de Supabase (recuperar contraseña y confirmar registro).
// Admite los dos formatos de Supabase:
//  - ?code=...        (plantilla por defecto; solo funciona en el mismo navegador)
//  - ?token_hash=...  (plantilla personalizada; funciona en cualquier dispositivo)
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const signup = searchParams.get("type") === "signup";

  const supabase = await createClient();
  let ok = false;
  if (tokenHash) {
    const { error } = await supabase.auth.verifyOtp({ type: signup ? "email" : "recovery", token_hash: tokenHash });
    ok = !error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  }

  if (signup) {
    // Cuenta confirmada: ya puede iniciar sesión (o el link venció y vuelve a pedir el acceso).
    return NextResponse.redirect(new URL(ok ? "/login?confirmado=1" : "/login", request.url));
  }
  return NextResponse.redirect(new URL(ok ? "/nueva-contrasena" : "/recuperar-contrasena?error=link", request.url));
}
