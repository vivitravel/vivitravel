import Link from "next/link";
import { Suspense } from "react";
import { getCategories } from "@/lib/data";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { AuthButtons, MobileAuthLinks } from "./AuthButtons";

export async function SiteHeader() {
  const categories = await getCategories();

  const links = [
    { href: "/destinos", label: "Destinos" },
    ...categories.map((c) => ({
      href: `/buscar?categoria=${c.slug}`,
      label: c.name === "Actividades y Experiencias" ? "Actividades" : c.name,
    })),
  ];

  // Con más de 7 enlaces ya no entran en una pantalla de notebook: el menú de celular se usa hasta 2xl.
  const wide = links.length > 7;

  return (
    <header className="header-scroll sticky top-0 z-40 print:hidden border-b border-border-soft bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 lg:gap-8">
        <Logo height={60} responsive />

        <nav aria-label="Principal" className={`hidden items-center gap-4 text-sm font-semibold 2xl:gap-5 ${wide ? "2xl:flex" : "xl:flex"}`}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="link-grow whitespace-nowrap pb-0.5 text-navy hover:text-turquoise">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Suspense fallback={<div className="h-8 w-24 animate-pulse rounded-lg bg-surface" />}>
            <AuthButtons />
          </Suspense>

          <MobileMenu wide={wide}>
            <Suspense>
              <MobileAuthLinks />
            </Suspense>
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-surface">
                {l.label}
              </Link>
            ))}
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
