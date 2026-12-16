import type { Metadata } from "next";
import { LegalLayout, getLegalData } from "@/components/LegalLayout";
import { DEFAULT_OG_IMAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: "Política de cookies",
  description:
    "Leé la política de cookies de Vivitravels: qué cookies usa el sitio, para qué sirven y cómo podés gestionarlas desde la configuración de tu navegador.",
  alternates: { canonical: "/cookies" },
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: "Política de cookies",
    description:
      "Leé la política de cookies de Vivitravels: qué cookies usa el sitio, para qué sirven y cómo podés gestionarlas desde la configuración de tu navegador.",
    url: "/cookies",
    siteName: "Vivitravels",
    locale: "es_AR",
    type: "website",
  },
};

// Texto provisto por el cliente (Anexo B de "terminos VIVITRAVELS.docx", 13/11/2026).
export default async function CookiesPage() {
  const d = await getLegalData();

  return (
    <LegalLayout title="Política de Cookies" updated={d.updated}>
      <p>
        En Vivitravels utilizamos tecnologías de cookies y archivos similares para facilitar y mejorar la experiencia de
        navegación de los usuarios en nuestra Plataforma de comparación y derivación turística.
      </p>

      <section>
        <h2>1. ¿Qué es una cookie?</h2>
        <p>
          Una cookie es un pequeño archivo de texto que los sitios web almacenan en el dispositivo (computadora,
          smartphone o tablet) del usuario cuando este los visita. Permiten recordar acciones y preferencias (como
          idioma, datos de inicio de sesión o patrones de navegación) durante un tiempo determinado.
        </p>
      </section>

      <section>
        <h2>2. Tipos de cookies que utilizamos</h2>
        <ul>
          <li>
            <strong>Cookies técnicas o estrictamente necesarias:</strong> son indispensables para que el sitio web
            funcione correctamente, permitiendo la navegación básica y el acceso a áreas seguras de la Plataforma.
          </li>
          <li>
            <strong>Cookies de análisis y rendimiento:</strong> nos permiten cuantificar el número de visitantes y
            analizar de forma estadística el uso que hacen los usuarios de Vivitravels (por ejemplo, qué opciones
            turísticas generan más clics de derivación). Esto nos ayuda a mejorar continuamente la oferta del sitio.
          </li>
          <li>
            <strong>Cookies de publicidad y remarketing:</strong> utilizadas por terceros (como redes sociales o motores
            de publicidad digital) para mostrar anuncios relevantes para el usuario en función de sus intereses de viaje
            cuando navega por otros sitios web o redes sociales.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Cookies de terceros</h2>
        <p>
          Vivitravels puede utilizar servicios de terceros (por ejemplo, Google Analytics o píxeles de seguimiento de
          redes sociales) que recopilan información con fines estadísticos y de medición de las campañas de derivación
          hacia los prestadores. Estos terceros pueden instalar sus propias cookies bajo sus respectivas políticas.
        </p>
      </section>

      <section>
        <h2>4. Cómo gestionar o deshabilitar las cookies</h2>
        <p>
          El usuario puede en todo momento configurar su navegador web para aceptar o rechazar todas las cookies, o bien
          para recibir un aviso en pantalla sobre la recepción de cada cookie y decidir en ese momento su instalación.
        </p>
        <p>
          Los pasos para configurar esto varían según el navegador utilizado (Google Chrome, Mozilla Firefox, Apple
          Safari, Microsoft Edge, etc.). Consultá la sección de “Ayuda” o “Configuración” de tu navegador para más
          detalles.
        </p>
        <p>
          Tené en cuenta que la desactivación de cookies técnicas o esenciales puede afectar el funcionamiento correcto
          de algunas secciones de la Plataforma.
        </p>
      </section>
    </LegalLayout>
  );
}
