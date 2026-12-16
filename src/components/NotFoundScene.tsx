import Link from "next/link";
import { Compass, Search } from "lucide-react";

type Action = { href: string; label: string };

type Props = {
  title: string;
  text: string;
  primary?: Action;
  secondary?: Action[];
  searchHint?: string;
};

const d = (n: number) => ({ "--d": n }) as React.CSSProperties;

export function NotFoundScene({
  title,
  text,
  primary = { href: "/", label: "Volver al inicio" },
  secondary = [
    { href: "/destinos", label: "Explorar destinos" },
    { href: "/buscar", label: "Buscar propuestas" },
  ],
  searchHint = "¿Qué estás buscando?",
}: Props) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-12 text-center sm:py-16">
      <svg viewBox="0 0 320 170" className="nf-scene anim-scale-in" aria-hidden="true" focusable="false">
        <ellipse cx="160" cy="158" rx="120" ry="7" fill="#092B4D" opacity="0.08" />
        <path className="nf-path" d="M18 128 C 70 40, 120 150, 175 84 S 262 30, 300 52" fill="none" stroke="#087F9D" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" />
        <g className="nf-plane">
          <path d="M0 0 L34 -14 L22 6 Z" fill="#FF991F" />
          <path d="M0 0 L22 6 L12 16 Z" fill="#E07F0A" />
          <path d="M34 -14 L12 16 L10 3 Z" fill="#FFC477" />
        </g>
        <g className="nf-pin">
          <path d="M232 138 C 205 108, 207 80, 232 80 C 257 80, 259 108, 232 138 Z" fill="#092B4D" />
          <circle cx="232" cy="100" r="14" fill="#fff" />
          <circle cx="227" cy="98" r="2" fill="#092B4D" />
          <circle cx="237" cy="98" r="2" fill="#092B4D" />
          <path d="M226 106 Q232 102 238 106" fill="none" stroke="#092B4D" strokeWidth="2" strokeLinecap="round" />
          <text x="252" y="76" fontSize="20" fontWeight="700" fill="#FF991F">?</text>
        </g>
        <g className="nf-cloud" fill="#fff" stroke="#087F9D" strokeOpacity="0.3" strokeWidth="2">
          <path d="M40 40 h42 a9 9 0 0 0 0 -18 a13 13 0 0 0 -25 -3 a11 11 0 0 0 -17 21 Z" />
        </g>
      </svg>

      <p className="nf-code anim-fade-up" aria-hidden="true" style={d(1)}>
        4<span className="nf-zero"><Compass aria-hidden="true" strokeWidth={2.5} /></span>4
      </p>
      <h1 className="anim-fade-up mt-2 text-balance text-2xl font-bold text-navy sm:text-3xl" style={d(2)}>{title}</h1>
      <p className="anim-fade-up mt-3 max-w-md text-balance text-muted" style={d(3)}>{text}</p>

      <form action="/buscar" role="search" className="anim-fade-up mt-6 flex w-full max-w-md flex-col gap-2 sm:flex-row" style={d(4)}>
        <label className="relative block flex-1">
          <span className="sr-only">{searchHint}</span>
          <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            name="q"
            maxLength={80}
            placeholder={searchHint}
            enterKeyHint="search"
            className="nf-input w-full rounded-card border border-border-soft bg-white py-3 pl-10 pr-3 text-base text-navy"
          />
        </label>
        <button type="submit" className="btn btn-secondary">Buscar</button>
      </form>

      <div className="anim-fade-up mt-5 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row" style={d(5)}>
        <Link href={primary.href} className="btn btn-primary">{primary.label}</Link>
        {secondary.map((a) => (
          <Link key={a.href} href={a.href} className="btn btn-ghost">{a.label}</Link>
        ))}
      </div>
    </main>
  );
}
