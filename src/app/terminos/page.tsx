import type { Metadata } from "next";
import Link from "next/link";
import { LegalLayout, TitularData, getLegalData } from "@/components/LegalLayout";
import { DEFAULT_OG_IMAGES } from "@/lib/site";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description:
    "Leé los términos y condiciones de uso de Vivitravels, la plataforma para descubrir destinos y prestadores turísticos de la Argentina.",
  alternates: { canonical: "/terminos" },
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: "Términos y condiciones",
    description:
      "Leé los términos y condiciones de uso de Vivitravels, la plataforma para descubrir destinos y prestadores turísticos de la Argentina.",
    url: "/terminos",
    siteName: "Vivitravels",
    locale: "es_AR",
    type: "website",
  },
};

// Texto provisto por el cliente (Drive > Legal > "terminos VIVITRAVELS.docx", 13/11/2026).
// Los datos del titular se cargan en Admin > Sitio.
export default async function TerminosPage() {
  const d = await getLegalData();

  return (
    <LegalLayout title="Términos y Condiciones de Uso" updated={d.updated}>
      <p>
        Estos Términos y Condiciones (en adelante, los <strong>“Términos”</strong>) regulan el acceso, navegación y uso
        del sitio web, aplicación y demás canales digitales operados bajo la marca comercial Vivitravels (en adelante la{" "}
        <strong>“Plataforma”</strong>).
      </p>
      <p>
        Al acceder, navegar o utilizar la Plataforma, el usuario declara haber leído, comprendido y aceptado estos
        Términos en su totalidad, quedando sujeto a ellos, sin perjuicio de los derechos irrenunciables que le
        correspondan conforme a la legislación de la República Argentina.
      </p>

      <section>
        <h2>1. Identificación del titular</h2>
        <p>
          La Plataforma es operada por {d.legalName}, CUIT {d.cuit}, con domicilio legal en {d.address}, correo
          electrónico de contacto {d.email} (en adelante, <strong>“Vivitravels”</strong>).
        </p>
      </section>

      <section>
        <h2>2. Objeto y modelo de operación de Vivitravels</h2>
        <p>
          Vivitravels opera exclusivamente como una plataforma digital de difusión, publicidad, comparación y derivación
          de tráfico (tipo metabuscador o directorio digital). Su única función es centralizar en un solo sitio web
          información y opciones proporcionadas por prestadores turísticos independientes para facilitar su
          visualización por parte de los usuarios.
        </p>
        <p>
          <strong>Ausencia de rol de agencia o intermediario contractual:</strong> Vivitravels no es una agencia de
          viajes, no comercializa paquetes turísticos, no interviene en la celebración del contrato entre el usuario y
          el prestador, no gestiona reservas, no procesa pagos, no emite comprobantes fiscales de los servicios ni
          percibe comisiones por la transacción final (salvo que se indique expresamente lo contrario respecto a un
          servicio propio y directo de la marca).
        </p>
        <p>
          <strong>Redireccionamiento:</strong> Al hacer clic en cualquier opción publicada, el usuario reconoce y acepta
          que abandona la esfera de control de Vivitravels y es redirigido de manera externa al sitio web, canal de
          atención (WhatsApp, redes sociales) o sistema del prestador correspondiente. Toda interacción, negociación,
          contratación, pago o cancelación se perfecciona única y exclusivamente entre el usuario y dicho prestador
          tercero. La contratación, confirmación de disponibilidad, fijación de precios finales, procesamiento de
          pagos, emisión de comprobantes y la prestación efectiva del servicio se realizan de forma directa y exclusiva
          entre el usuario y el prestador correspondiente, bajo la entera responsabilidad de estos últimos.
        </p>
        <p>
          La descripción anterior no excluye las responsabilidades que legalmente pudieran corresponder a Vivitravels
          por sus propios actos, contenidos, servicios propios o por normas de orden público aplicables en materia de
          lealtad comercial y defensa del consumidor.
        </p>
      </section>

      <section>
        <h2>3. Usuarios</h2>
        <p>
          Podrán utilizar la Plataforma las personas humanas con capacidad legal suficiente para contratar y realizar
          los actos que correspondan. Los menores de edad deberán navegar bajo la supervisión y responsabilidad de sus
          padres o tutores.
        </p>
        <p>
          El usuario se compromete a utilizar la Plataforma de buena fe, con fines estrictamente lícitos y respetando
          estos Términos, la moral, las buenas costumbres y la legislación aplicable. Cuando se solicite información
          para realizar una consulta, suscribirse a novedades o ser derivado a un prestador, el usuario deberá
          proporcionar datos verdaderos, completos y actualizados.
        </p>
      </section>

      <section>
        <h2>4. Prestadores y ofertantes publicados</h2>
        <p>
          Los alojamientos, actividades, vuelos, comercios y demás prestadores exhibidos en Vivitravels son terceros
          independientes, ajenos jurídicamente a Vivitravels, salvo indicación expresa en contrario.
        </p>
        <p>
          Cada prestador es el único responsable de mantener actualizada, veraz y exacta la información correspondiente
          a sus servicios, incluyendo características, disponibilidad, condiciones, restricciones, habilitaciones
          comerciales, precios, impuestos y tasas aplicables.
        </p>
        <p>
          Vivitravels se reserva el derecho, sin que ello implique obligación, de solicitar correcciones, suspender
          temporalmente o retirar de manera definitiva aquellas publicaciones en las que detecte información
          manifiestamente incorrecta, desactualizada, ilícita, engañosa o incompatible con los estándares de calidad de
          la Plataforma.
        </p>
      </section>

      <section>
        <h2>5. Información, precios y disponibilidad</h2>
        <p>
          Vivitravels procura que la información exhibida en la Plataforma sea clara, veraz y actualizada. Sin embargo,
          dado que gran parte de los contenidos y precios son provistos directamente por terceros independientes, pueden
          sufrir modificaciones posteriores a su publicación ajenas al control directo de Vivitravels.
        </p>
        <p>
          Antes de confirmar cualquier reserva o pago en el sitio del ofertante, el usuario tiene la obligación de
          verificar con el prestador final las condiciones vigentes, tales como: precio final total, moneda de cobro,
          impuestos locales o tasas de embarque, políticas de cancelación y reembolso, restricciones de equipaje, fechas
          y características esenciales del servicio.
        </p>
        <p>
          Cuando una oferta o servicio sea emitido y comercializado directamente por Vivitravels (servicio propio), se
          informarán las condiciones aplicables de manera clara y se respetarán los derechos del consumidor previstos
          por la Ley N° 24.240 y concordantes.
        </p>
      </section>

      <section>
        <h2>6. Derivación y enlaces a sitios de terceros</h2>
        <p>
          La Plataforma incluye botones, hipervínculos, banners, códigos QR o medios de contacto (como enlaces a
          WhatsApp o pasarelas externas) que derivan al usuario al sitio web o canal oficial del prestador.
        </p>
        <p>
          Desde el momento en que el usuario abandona Vivitravels e interactúa en un entorno o canal externo, su
          navegación y transacciones quedan sujetas a los Términos y Condiciones y a las Políticas de Privacidad del
          tercero correspondiente.
        </p>
        <p>
          Vivitravels no asume control técnico ni responsabilidad sobre la disponibilidad, seguridad, exactitud de
          contenidos o transacciones financieras que se lleven a cabo en los sitios web de los prestadores externos.
        </p>
        <p>
          Cualquier reclamo derivado de la ejecución, incumplimiento, modificaciones o cancelaciones del servicio
          turístico deberá realizarse directamente ante el prestador que lo comercializó y ejecutó. Vivitravels no
          asume responsabilidad alguna ante incumplimiento de los prestadores, ni en forma directa ni en forma
          solidaria.
        </p>
      </section>

      <section>
        <h2>7. Consultas, leads y comunicaciones</h2>
        <p>
          Cuando el usuario complete formularios de consulta, solicite presupuestos o manifieste interés en ser
          contactado por un prestador a través de Vivitravels, la Plataforma recopilará y tratará los datos necesarios
          para gestionar dicha solicitud y, cuando corresponda y exista base legal para ello, transmitirlos al prestador
          elegido para que este dé curso a la atención.
        </p>
        <p>
          El envío de comunicaciones comerciales, newsletters o campañas promocionales estará sujeto al consentimiento
          previo del usuario, quien podrá en todo momento solicitar su baja mediante los mecanismos de exclusión
          (opt-out) incluidos en cada mensaje.
        </p>
      </section>

      <section>
        <h2>8. Datos personales y privacidad</h2>
        <p>
          El tratamiento de los datos personales recopilados a través de la Plataforma se regirá por la Política de
          Privacidad de Vivitravels y por la Ley de Protección de Datos Personales N° 25.326 de la República Argentina.
        </p>
        <p>
          Los usuarios podrán ejercer sus derechos de acceso, rectificación, actualización y supresión enviando una
          solicitud al canal de privacidad informado en la Política de Privacidad de la Plataforma.
        </p>
        <p>
          Ver{" "}
          <Link href="/privacidad" className="font-semibold text-turquoise underline">
            Política de Privacidad
          </Link>
          .
        </p>
      </section>

      <section>
        <h2>9. Cookies, medición y publicidad digital</h2>
        <p>
          Vivitravels podrá utilizar tecnologías de medición, cookies, píxeles de seguimiento (como Meta Pixel, Google
          Analytics o similares) y herramientas de análisis para optimizar la experiencia de navegación, medir el
          tráfico, evaluar el rendimiento de las campañas de derivación y realizar acciones de remarketing. Estas
          herramientas se informarán debidamente conforme a los estándares aplicables.
        </p>
        <p>
          Ver{" "}
          <Link href="/cookies" className="font-semibold text-turquoise underline">
            Política de Cookies
          </Link>
          .
        </p>
      </section>

      <section>
        <h2>10. Propiedad intelectual</h2>
        <p>
          La marca Vivitravels, su logotipo, diseño gráfico, software, arquitectura de la plataforma, textos, bases de
          datos, fotografías y demás contenidos propios están protegidos por las leyes de propiedad intelectual e
          industrial de la República Argentina y tratados internacionales.
        </p>
        <p>
          Los logotipos, marcas, imágenes y descripciones de los prestadores turísticos pertenecen a sus respectivos
          titulares. Su exhibición en Vivitravels se realiza con fines exclusivamente informativos, de comparación y
          derivación, contando con las autorizaciones o el uso legítimo comercial correspondiente.
        </p>
      </section>

      <section>
        <h2>11. Usos prohibidos</h2>
        <p>Queda terminantemente prohibido utilizar la Plataforma para:</p>
        <ul>
          <li>Realizar actividades ilícitas, fraudulentas, contrarias a la buena fe o a la ley.</li>
          <li>
            Introducir o difundir virus informáticos, malware o cualquier código malicioso que pueda dañar los sistemas
            de Vivitravels y/o de terceros.
          </li>
          <li>Intentar acceder sin autorización a los servidores, bases de datos o sistemas de la Plataforma.</li>
          <li>
            Extraer información o realizar prácticas de scraping masivo de los datos de los prestadores publicados sin
            autorización expresa.
          </li>
          <li>Utilizar la marca o contenidos de Vivitravels para suplantar identidad o con fines de engaño.</li>
        </ul>
      </section>

      <section>
        <h2>12. Limitación de responsabilidad</h2>
        <p>
          La responsabilidad de Vivitravels se limita estrictamente a la disponibilidad técnica de su plataforma digital
          y a la exhibición de la información provista por terceros, bajo los estándares de una obligación de medio y no
          de resultado.
        </p>
        <p>
          <strong>Exclusión total sobre los servicios turísticos:</strong> Vivitravels no asume ninguna clase de
          responsabilidad, contractual ni extracontractual, por la efectiva prestación, calidad, cantidad, seguridad,
          precios, tarifas, impuestos, modificaciones, demoras, cancelaciones, reprogramaciones, quiebras,
          incumplimientos, daños, accidentes o perjuicios de cualquier índole derivados de los servicios contratados por
          el usuario con los prestadores turísticos publicados.
        </p>
        <p>
          <strong>Veracidad de la información de terceros:</strong> Dado que los datos, descripciones, fotos, tarifas y
          disponibilidades de los alojamientos, excursiones o vuelos son provistos y actualizados de manera directa por
          los prestadores, Vivitravels no garantiza la exactitud absoluta de dichos contenidos y queda eximida de
          cualquier reclamo derivado de errores u omisiones en la información comercial de los terceros. Asimismo,
          debido a que Vivitravels opera como un canal de derivación e intermediación informativa, no se responsabiliza
          por los daños, perjuicios, cancelaciones, demoras, incumplimientos, accidentes, quiebras o deficiencias en la
          prestación de los servicios contratados por el usuario directamente con los prestadores turísticos externos.
        </p>
        <p>
          Cualquier tipo de reclamo, devolución de dinero, compensación o diferendo legal derivado de la contratación del
          servicio turístico deberá ser dirigido exclusiva y directamente contra el prestador responsable, manteniendo a
          Vivitravels totalmente indemne frente a cualquier reclamo administrativo o judicial.
        </p>
      </section>

      <section>
        <h2>13. Reclamos, soporte y canales de atención</h2>
        <p>
          Para cualquier duda, inconveniente técnico con la Plataforma o consulta sobre el funcionamiento del servicio de
          derivación, los usuarios pueden comunicarse a través de {d.email}.
        </p>
        <p>
          Si el reclamo está vinculado a un servicio ya contratado (vuelo, excursión, hotel), Vivitravels podrá, a título
          de cortesía, facilitar los datos de contacto del prestador responsable, sin que ello implique asumir la
          responsabilidad directa por la solución de dicho reclamo comercial.
        </p>
      </section>

      <section>
        <h2>14. Modificaciones de la Plataforma y de estos Términos</h2>
        <p>
          Vivitravels podrá actualizar, modificar o suspender temporal o definitivamente las funcionalidades de la
          Plataforma, así como revisar y actualizar estos Términos cuando existan cambios operativos, tecnológicos,
          comerciales o normativos.
        </p>
        <p>
          Las modificaciones entrarán en vigencia a partir de su publicación en el sitio web, indicando la fecha de
          última actualización. Las modificaciones no afectarán derechos adquiridos con anterioridad.
        </p>
      </section>

      <section>
        <h2>15. Legislación aplicable y jurisdicción</h2>
        <p>Estos Términos y Condiciones se rigen en todos sus puntos por las leyes de la República Argentina.</p>
        <p>
          Para cualquier controversia derivada de la interpretación, validez o cumplimiento de estos Términos, o bien por
          el uso de la Plataforma, las partes se someten a los tribunales ordinarios competentes según el domicilio del
          consumidor, conforme a la normativa protectora vigente en la República Argentina.
        </p>
      </section>

      <section>
        <h2>16. Datos de contacto</h2>
        <TitularData d={d} privacy />
      </section>
    </LegalLayout>
  );
}
