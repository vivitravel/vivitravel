import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";

type Props = { className: string; children: React.ReactNode };

const SIGNUP = "/registro?tipo=prestador";

/**
 * Botón para publicar un negocio. Sin sesión lleva al registro de prestador (con el texto que
 * se le pase); con sesión lleva a donde corresponde, sin pedir que cree otra cuenta.
 */
export function ProviderCta({ className, children }: Props) {
  return (
    <Suspense
      fallback={
        <Link href={SIGNUP} className={className}>
          {children}
        </Link>
      }
    >
      <CtaForUser className={className}>{children}</CtaForUser>
    </Suspense>
  );
}

async function CtaForUser({ className, children }: Props) {
  const user = await getCurrentUser();
  const [href, label] =
    user?.rol === "viajero"
      ? ["/prestador/onboarding", "Publicar mi negocio"]
      : user?.rol === "prestador"
        ? ["/prestador/plan", "Ir a mi plan"]
        : user?.rol === "admin"
          ? ["/admin/planes", "Administrar planes"]
          : [SIGNUP, children];
  return (
    <Link href={href as string} className={className}>
      {label}
    </Link>
  );
}
