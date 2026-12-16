// Dirección pública del sitio (la usan los mails, el mapa del sitio, los datos para buscadores y el
// link de recuperar contraseña). Se puede cambiar con NEXT_PUBLIC_SITE_URL en Vercel.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.vivitravels.com.ar").replace(/\/+$/, "");
export const SITE_NAME = "Vivitravels";
export const DEFAULT_OG_IMAGES = [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Vivitravels, viví más destinos" }];
