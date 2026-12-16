import { NotFoundScene } from "@/components/NotFoundScene";

export default function PublicacionNotFound() {
  return (
    <NotFoundScene
      title="Esta propuesta se tomó vacaciones"
      text="Puede que ya no esté publicada o que el enlace tenga un error. Buscá por nombre o lugar y seguro encontrás algo parecido."
      primary={{ href: "/buscar", label: "Buscar propuestas" }}
      secondary={[
        { href: "/destinos", label: "Explorar destinos" },
        { href: "/", label: "Ir al inicio" },
      ]}
      searchHint="Buscá por nombre o lugar"
    />
  );
}
