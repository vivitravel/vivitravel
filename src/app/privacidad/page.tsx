import type { Metadata } from "next";
import { LegalLayout, TitularData, getLegalData } from "@/components/LegalLayout";
import { DEFAULT_OG_IMAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description:
    "Leé la política de privacidad de Vivitravels: qué datos personales se recopilan cuando usás la plataforma, para qué se usan y cómo se protegen.",
  alternates: { canonical: "/privacidad" },
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: "Política de privacidad",
    description:
      "Leé la política de privacidad de Vivitravels: qué datos personales se recopilan cuando usás la plataforma, para qué se usan y cómo se protegen.",
    url: "/privacidad",
    siteName: "Vivitravels",
    locale: "es_AR",
    type: "website",
  },
};

// Texto provisto por el cliente (Anexo A de "terminos VIVITRAVELS.docx", 13/11/2026).
export default async function PrivacidadPage() {
  const d = await getLegalData();

  return (
    <LegalLayout title="Política de Privacidad" updated={d.updated}>
      <p>
        En Vivitravels (en adelante, la <strong>“Plataforma”</strong>), operada por {d.legalName} (en adelante, el{" "}
        <strong>“Titular”</strong>), la privacidad de nuestros usuarios es una prioridad. La presente Política de
        Privacidad describe cómo recopilamos, utilizamos, tratamos y protegemos los datos personales que nos
        proporcionás al navegar por nuestra web o al interactuar con nuestros canales digitales.
      </p>

      <section>
        <h2>1. Responsable del tratamiento</h2>
        <TitularData d={d} privacy />
      </section>

      <section>
        <h2>2. Datos que recopilamos</h2>
        <p>Recopilamos únicamente los datos necesarios para cumplir con las finalidades de la Plataforma:</p>
        <ul>
          <li>
            <strong>Datos facilitados voluntariamente por el usuario:</strong> nombre, apellido, correo electrónico,
            número de teléfono y preferencias de viaje cuando completás formularios de consulta, solicitás presupuestos,
            te suscribís a nuestro boletín (newsletter) o pedís ser contactado por un prestador turístico.
          </li>
          <li>
            <strong>Datos de navegación (automáticos):</strong> dirección IP, tipo de navegador, sistema operativo,
            páginas visitadas dentro de Vivitravels, tiempo de permanencia y enlaces a través de los cuales el usuario
            abandona nuestra Plataforma hacia los sitios web de los prestadores terceros.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Finalidad del tratamiento de los datos</h2>
        <p>Los datos personales recopilados se utilizan para las siguientes finalidades:</p>
        <ul>
          <li>Gestionar, responder y dar curso a las consultas o solicitudes de información enviadas por el usuario.</li>
          <li>
            <strong>Derivación y contacto con prestadores:</strong> cuando el usuario solicita explícitamente ser
            derivado o contactado por un prestador turístico independiente (alojamiento, aerolínea, agencia,
            excursión), transmitir los datos estrictamente necesarios a dicho prestador para que pueda gestionar la
            solicitud.
          </li>
          <li>
            Enviar comunicaciones comerciales, ofertas, novedades o campañas publicitarias de Vivitravels (únicamente
            cuando el usuario haya prestado su consentimiento previo).
          </li>
          <li>Mejorar el funcionamiento, la seguridad y la experiencia de usuario en la Plataforma mediante analítica web.</li>
        </ul>
      </section>

      <section>
        <h2>4. Destinatarios de los datos y cesión a terceros</h2>
        <p>Vivitravels no comercializa ni alquila datos personales a terceros. Los datos podrán ser compartidos exclusivamente con:</p>
        <ul>
          <li>
            <strong>Prestadores turísticos:</strong> única y exclusivamente cuando el usuario solicite de manera
            voluntaria una cotización, reserva o contacto con un prestador ofertado en la web, los datos de contacto
            serán derivados a este último para que proceda con la atención. Una vez que el usuario interactúa en el
            canal del tercero, se aplican las políticas de privacidad de dicho tercero.
          </li>
          <li>
            <strong>Proveedores de servicios tecnológicos:</strong> proveedores de alojamiento web (hosting),
            herramientas de envío de correos masivos y analítica que prestan servicios a Vivitravels bajo estrictos
            acuerdos de confidencialidad.
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Base legal del tratamiento</h2>
        <p>
          El tratamiento de los datos se realiza conforme a la Ley N° 25.326 de Protección de Datos Personales de la
          República Argentina, basándose en el consentimiento libre, expreso e informado otorgado por el usuario al
          completar formularios y navegar por el sitio, así como en el interés legítimo de operar eficientemente el
          servicio de derivación.
        </p>
      </section>

      <section>
        <h2>6. Derechos del titular de los datos (derechos ARCO)</h2>
        <p>
          El titular de los datos personales tiene la facultad de ejercer los derechos de acceso, rectificación,
          actualización y supresión de sus datos en forma gratuita a intervalos no inferiores a seis meses, salvo que se
          acredite un interés legítimo al efecto conforme lo establecido en el artículo 14 de la Ley N° 25.326.
        </p>
        <p>
          <strong>Cómo ejercerlos:</strong> podés enviar una solicitud formal por correo electrónico a {d.email},
          acreditando fehacientemente tu identidad.
        </p>
        <p>
          <strong>Aviso legal de control (Argentina):</strong> la AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, Órgano de
          Control de la Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que se interpongan con
          relación al incumplimiento de las normas sobre protección de datos personales.
        </p>
      </section>

      <section>
        <h2>7. Seguridad de la información</h2>
        <p>
          Vivitravels implementa medidas de seguridad técnicas y organizativas razonables para proteger los datos
          personales contra accesos no autorizados, pérdida, alteración o divulgación indebida.
        </p>
      </section>

      <section>
        <h2>8. Modificaciones de la Política de Privacidad</h2>
        <p>
          Nos reservamos el derecho de modificar esta Política de Privacidad en cualquier momento. Cualquier cambio
          sustancial será debidamente comunicado en la Plataforma.
        </p>
      </section>
    </LegalLayout>
  );
}
