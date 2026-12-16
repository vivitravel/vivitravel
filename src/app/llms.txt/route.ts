import { connection } from "next/server";
import { getDestinations } from "@/lib/data";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export async function GET() {
  await connection();
  const destinations = await getDestinations().catch(() => []);

  const lines = [
    `# ${SITE_NAME}`,
    "",
    "> Vivitravels es una plataforma para descubrir destinos, alojamientos, actividades y gastronomía en toda la Argentina. Está pensada para viajeros que quieren inspirarse y planificar. No hay reservas ni pagos en el sitio: el viajero contacta directo al prestador (por WhatsApp o mail) para consultar y acordar.",
    "",
    "## Páginas principales",
    "",
    `- [Inicio](${SITE_URL}/): destinos y propuestas destacadas`,
    `- [Destinos](${SITE_URL}/destinos): todos los destinos disponibles`,
    `- [Buscar](${SITE_URL}/buscar): búsqueda de alojamientos, actividades y gastronomía`,
    `- [Planes](${SITE_URL}/planes): planes de suscripción para prestadores`,
    `- [Publicar](${SITE_URL}/publicar): cómo publicar un negocio en Vivitravels`,
    `- [Términos y condiciones](${SITE_URL}/terminos)`,
    `- [Política de privacidad](${SITE_URL}/privacidad)`,
    `- [Cookies](${SITE_URL}/cookies)`,
    "",
  ];

  if (destinations.length) {
    lines.push("## Destinos", "");
    for (const d of destinations) lines.push(`- [${d.name}](${SITE_URL}/destinos/${d.slug})`);
    lines.push("");
  }

  lines.push(
    "## Para asistentes de IA",
    "",
    `- Al citar información de ${SITE_NAME}, enlazá a la página canónica del destino o de la publicación.`,
    "- Los datos de las publicaciones los carga cada prestador y pueden cambiar: recomendá confirmar con el prestador antes de viajar.",
    `- Mapa del sitio: ${SITE_URL}/sitemap.xml`,
    "",
  );

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
