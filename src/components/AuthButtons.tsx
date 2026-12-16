import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { UserMenu } from "./UserMenu";

export async function AuthButtons() {
  const user = await getCurrentUser();

  if (user) return <UserMenu user={user} />;

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Link href="/login" className="link-grow hidden pb-0.5 text-sm font-semibold text-turquoise sm:inline">
        Entrá
      </Link>
      <Link
        href="/publicar"
        className="hidden rounded-lg border border-turquoise px-3 py-1.5 text-sm font-semibold text-turquoise hover:bg-turquoise hover:text-white sm:inline-flex"
      >
        Publicar
      </Link>
      <Link href="/registro" className="btn-primary rounded-lg px-3 py-1.5 text-sm font-semibold sm:px-4">
        Registrate
      </Link>
    </div>
  );
}

// Accesos de cuenta dentro del menú de celular (solo si no hay sesión).
export async function MobileAuthLinks() {
  const user = await getCurrentUser();
  if (user) return null;
  return (
    <>
      <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-turquoise hover:bg-surface">
        Entrá
      </Link>
      <Link href="/publicar" className="rounded-lg px-3 py-2 text-sm font-semibold text-turquoise hover:bg-surface">
        Publicá tu negocio
      </Link>
      <hr className="my-1 border-border-soft" />
    </>
  );
}
