import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
      <Compass size={56} className="anim-float text-turquoise" aria-hidden="true" />
      <h1 className="anim-fade-up text-4xl font-bold">No encontramos esa página</h1>
      <p className="anim-fade-up text-muted" style={{ "--d": 1 } as React.CSSProperties}>Puede que la propuesta ya no esté publicada o que el enlace sea incorrecto.</p>
      <Link href="/" className="btn btn-primary anim-fade-up" style={{ "--d": 2 } as React.CSSProperties}>Volver al inicio</Link>
    </main>
  );
}
