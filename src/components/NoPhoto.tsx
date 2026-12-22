import Image from "next/image";

// Relleno para propuestas sin foto: el ícono de Vivitravels en vez de un texto vacío.
export function NoPhoto({ size = 72, className = "" }: { size?: number; className?: string }) {
  return (
    <div
      role="img"
      aria-label="Esta propuesta todavía no tiene fotos"
      className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-surface to-white ${className}`}
    >
      <Image src="/brand/logo-icon-v.png" alt="" width={size} height={size} className="opacity-40" style={{ width: size, height: size }} />
    </div>
  );
}
