import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { withNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Confirmá tu email" };

type Props = { searchParams: Promise<{ next?: string }> };

const buttonCls = "btn-primary inline-block rounded-lg px-6 py-2.5 text-sm font-semibold";

// Conserva ?next para que, al iniciar sesión, vuelva a la página donde estaba
async function LoginLink({ searchParams }: Props) {
  const { next } = await searchParams;
  return (
    <Link href={withNext("/login", next)} className={buttonCls}>
      Ir al login
    </Link>
  );
}

export default function ConfirmacionPage({ searchParams }: Props) {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-16">
      <div className="anim-fade-up w-full max-w-sm text-center">
        <div className="mb-6 flex justify-center">
          <div className="anim-scale-in flex h-16 w-16 items-center justify-center rounded-full bg-surface text-4xl" style={{ "--d": 2 } as React.CSSProperties}>
            ✉️
          </div>
        </div>
        <h1 className="mb-3 text-2xl font-bold text-navy">Chequeá tu email</h1>
        <p className="mb-8 text-sm text-navy/60">
          Te mandamos un link de confirmación. Hacé clic en él para activar tu cuenta y después iniciá sesión.
        </p>
        <Suspense fallback={<Link href="/login" className={buttonCls}>Ir al login</Link>}>
          <LoginLink searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
