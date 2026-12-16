import { NotFoundScene } from "@/components/NotFoundScene";

export default function DestinoNotFound() {
  return (
    <NotFoundScene
      title="Ese destino todavía no está en el mapa"
      text="Quizás el enlace tiene un error o aún no llegamos hasta ahí. Mirá los destinos que sí tenemos y elegí tu próxima escapada."
      primary={{ href: "/destinos", label: "Ver todos los destinos" }}
      secondary={[
        { href: "/buscar", label: "Buscar propuestas" },
        { href: "/", label: "Ir al inicio" },
      ]}
    />
  );
}
