import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vivitravels",
    short_name: "ViviTravels",
    description: "Descubrí destinos, alojamientos, actividades y gastronomía en toda la Argentina.",
    lang: "es-AR",
    start_url: "/",
    display: "standalone",
    theme_color: "#092B4D",
    background_color: "#ffffff",
    icons: [{ src: "/icon.png", sizes: "256x256", type: "image/png", purpose: "any" }],
  };
}
