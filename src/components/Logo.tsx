import Image from "next/image";
import Link from "next/link";

// Layout horizontal: ícono V a la izquierda, texto "ViviTravels / Viví más destinos" a la derecha.
// responsive: más chico en celular para que el encabezado entre completo en 390 px.
export function Logo({
  light = false,
  height = 64,
  responsive = false,
}: {
  light?: boolean;
  height?: number;
  responsive?: boolean;
}) {
  const textColor = light ? "text-white" : "text-[#092B4D]";
  const taglineColor = light ? "text-white/70" : "text-[#087F9D]";
  // Ícono a color: recorte del logo oficial que mandó el cliente el 10/11 (más limpio que el vectorizado).
  const icon = light ? "/brand/logo-icon-white.svg" : "/brand/logo-icon-v.png";

  if (responsive) {
    return (
      <Link href="/" aria-label="Vivitravels, inicio" className="inline-flex shrink-0 items-center gap-2 transition-transform duration-300 hover:scale-105 sm:gap-3">
        <Image src={icon} alt="" width={height} height={height} priority className="h-10 w-10 sm:h-[60px] sm:w-[60px]" />
        <span className="flex flex-col leading-none">
          <span className={`text-lg font-extrabold tracking-tight sm:text-[25px] ${textColor}`}>ViviTravels</span>
          <span className={`text-[10px] font-medium sm:text-[13px] ${taglineColor}`}>Viví más destinos</span>
        </span>
      </Link>
    );
  }

  return (
    <Link href="/" aria-label="Vivitravels, inicio" className="inline-flex shrink-0 items-center gap-3 transition-transform duration-300 hover:scale-105">
      <Image src={icon} alt="" width={height} height={height} priority />
      <span className="flex flex-col leading-none">
        <span className={`font-extrabold tracking-tight ${textColor}`} style={{ fontSize: Math.round(height * 0.42) }}>
          ViviTravels
        </span>
        <span className={`font-medium ${taglineColor}`} style={{ fontSize: Math.round(height * 0.22) }}>
          Viví más destinos
        </span>
      </span>
    </Link>
  );
}
