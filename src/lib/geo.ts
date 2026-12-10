export type Coords = { lat: number; lng: number };

// Rectángulo que contiene la Argentina: evita coordenadas invertidas o de otro país.
export function inArgentina({ lat, lng }: Coords) {
  return lat <= -21 && lat >= -56 && lng <= -53 && lng >= -74;
}

const NUM = "(-?\\d{1,3}(?:\\.\\d+)?)";

/**
 * Lee coordenadas de lo que pega un prestador: "-41.13, -71.42" o un link de Google Maps
 * (formatos @lat,lng · !3dlat!4dlng · q= / query= / ll=). Los links cortos no las incluyen.
 */
export function parseCoords(input: string): Coords | null {
  let text = input.trim();
  try {
    text = decodeURIComponent(text);
  } catch {
    /* link mal codificado: se intenta igual */
  }
  const patterns = [
    new RegExp(`!3d${NUM}!4d${NUM}`), // punto exacto del lugar (tiene prioridad sobre el centro del mapa)
    new RegExp(`[?&](?:q|query|ll|destination)=${NUM},\\s*\\+?${NUM}`),
    new RegExp(`@${NUM},${NUM}`),
    new RegExp(`^${NUM}\\s*[,;]\\s*${NUM}$`),
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (!m) continue;
    const coords = { lat: Number(m[1]), lng: Number(m[2]) };
    if (inArgentina(coords)) return coords;
  }
  return null;
}
