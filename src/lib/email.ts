import { Resend } from "resend";
import { SITE_URL as SITE } from "@/lib/site";

let _resend: Resend | null = null;
function getResend() {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY ?? "");
  return _resend;
}
const FROM = process.env.RESEND_FROM ?? "Vivitravels <noreply@vivitravels.com.ar>";

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function baseTemplate(title: string, body: string) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f5f7fa;font-family:'Helvetica Neue',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
  <tr><td align="center">
    <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08);">
      <!-- Header -->
      <tr>
        <td style="background:#092B4D;padding:28px 32px;">
          <a href="${SITE}" style="text-decoration:none;">
            <span style="color:#fff;font-size:22px;font-weight:800;letter-spacing:-.5px;">VIVITRAVELS</span>
          </a>
        </td>
      </tr>
      <!-- Body -->
      <tr>
        <td style="padding:36px 32px 24px;">
          ${body}
        </td>
      </tr>
      <!-- Footer -->
      <tr>
        <td style="padding:20px 32px 32px;border-top:1px solid #eef0f3;">
          <p style="margin:0;font-size:12px;color:#8a9ab0;line-height:1.6;">
            Recibiste este mail porque tenés una cuenta en Vivitravels.<br/>
            <a href="${SITE}" style="color:#087F9D;text-decoration:none;">vivitravels.com.ar</a>
          </p>
        </td>
      </tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

export async function sendApprovalEmail({
  to,
  listingTitle,
  listingSlug,
}: {
  to: string;
  listingTitle: string;
  listingSlug: string;
}) {
  const url = `${SITE}/publicacion/${listingSlug}`;
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#092B4D;">¡Tu publicación fue aprobada!</h1>
    <p style="margin:0 0 24px;font-size:15px;color:#4a5568;line-height:1.7;">
      Tu propuesta <strong>${escapeHtml(listingTitle)}</strong> ya está visible en Vivitravels y los viajeros pueden encontrarla.
    </p>
    <a href="${url}" style="display:inline-block;background:#087F9D;color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 28px;border-radius:10px;">
      Ver mi publicación
    </a>
    <p style="margin:28px 0 0;font-size:14px;color:#4a5568;line-height:1.7;">
      Podés ver las estadísticas (vistas, clics y guardados) desde tu
      <a href="${SITE}/prestador/estadisticas" style="color:#087F9D;">portal del prestador</a>.
    </p>`;

  return getResend().emails.send({
    from: FROM,
    to,
    subject: `✅ Tu publicación "${listingTitle}" fue aprobada`,
    html: baseTemplate("Publicación aprobada", body),
  });
}

export async function sendRejectionEmail({
  to,
  listingTitle,
  reason,
}: {
  to: string;
  listingTitle: string;
  reason: string;
}) {
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#092B4D;">Tu publicación necesita ajustes</h1>
    <p style="margin:0 0 20px;font-size:15px;color:#4a5568;line-height:1.7;">
      Revisamos tu propuesta <strong>${escapeHtml(listingTitle)}</strong> y por el momento no pudo ser aprobada.
    </p>
    <div style="background:#fef2f2;border-left:4px solid #ef4444;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;font-size:14px;color:#b91c1c;line-height:1.7;"><strong>Motivo:</strong> ${escapeHtml(reason)}</p>
    </div>
    <p style="margin:0 0 24px;font-size:15px;color:#4a5568;line-height:1.7;">
      Podés editar tu publicación, hacer las correcciones necesarias y volver a enviarla para revisión.
    </p>
    <a href="${SITE}/prestador" style="display:inline-block;background:#092B4D;color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 28px;border-radius:10px;">
      Ir a mis publicaciones
    </a>`;

  return getResend().emails.send({
    from: FROM,
    to,
    subject: `Tu publicación "${listingTitle}" necesita ajustes`,
    html: baseTemplate("Publicación rechazada", body),
  });
}

// ── Avisos al administrador ─────────────────────────────────────

function adminButton(href: string, label: string) {
  return `<a href="${href}" style="display:inline-block;background:#087F9D;color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 28px;border-radius:10px;">${label}</a>`;
}

function detailRow(label: string, value: string | null | undefined) {
  if (!value) return "";
  return `<tr><td style="padding:4px 12px 4px 0;font-size:14px;color:#8a9ab0;white-space:nowrap;vertical-align:top;">${label}</td><td style="padding:4px 0;font-size:14px;color:#092B4D;">${escapeHtml(value)}</td></tr>`;
}

export async function sendAdminNewListingEmail({
  to,
  listingTitle,
  providerName,
  location,
}: {
  to: string;
  listingTitle: string;
  providerName: string;
  location: string | null;
}) {
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#092B4D;">Hay una propuesta nueva para revisar</h1>
    <p style="margin:0 0 20px;font-size:15px;color:#4a5568;line-height:1.7;">
      <strong>${escapeHtml(providerName)}</strong> envió una propuesta y está esperando que la revises.
    </p>
    <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
      ${detailRow("Propuesta", listingTitle)}
      ${detailRow("Prestador", providerName)}
      ${detailRow("Lugar", location)}
    </table>
    ${adminButton(`${SITE}/admin/publicaciones?status=in_review`, "Revisar propuestas")}`;

  return getResend().emails.send({
    from: FROM,
    to,
    subject: `Nueva propuesta para revisar: ${listingTitle}`,
    html: baseTemplate("Propuesta nueva", body),
  });
}

export async function sendAdminNewProviderEmail({
  to,
  businessName,
  location,
  contact,
}: {
  to: string;
  businessName: string;
  location: string | null;
  contact: string | null;
}) {
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#092B4D;">Se registró un prestador nuevo</h1>
    <p style="margin:0 0 20px;font-size:15px;color:#4a5568;line-height:1.7;">
      <strong>${escapeHtml(businessName)}</strong> creó su perfil en Vivitravels.
    </p>
    <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
      ${detailRow("Negocio", businessName)}
      ${detailRow("Lugar", location)}
      ${detailRow("Contacto", contact)}
    </table>
    ${adminButton(`${SITE}/admin/prestadores`, "Ver prestadores")}`;

  return getResend().emails.send({
    from: FROM,
    to,
    subject: `Nuevo prestador registrado: ${businessName}`,
    html: baseTemplate("Prestador nuevo", body),
  });
}

// ── Avisos al prestador ─────────────────────────────────────────

export async function sendListingReceivedEmail({ to, listingTitle }: { to: string; listingTitle: string }) {
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#092B4D;">Recibimos tu propuesta</h1>
    <p style="margin:0 0 20px;font-size:15px;color:#4a5568;line-height:1.7;">
      Tu propuesta <strong>${escapeHtml(listingTitle)}</strong> ya está en revisión. El equipo de Vivitravels la revisa y, cuando la apruebe, te avisamos por mail y se publica en el sitio.
    </p>
    <a href="${SITE}/prestador" style="display:inline-block;background:#087F9D;color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 28px;border-radius:10px;">
      Ir a mi portal
    </a>`;

  return getResend().emails.send({
    from: FROM,
    to,
    subject: `Recibimos tu propuesta "${listingTitle}"`,
    html: baseTemplate("Propuesta recibida", body),
  });
}

export async function sendPlanActivatedEmail({
  to,
  providerName,
  planName,
  expiresAt,
}: {
  to: string;
  providerName: string;
  planName: string;
  expiresAt: Date;
}) {
  const dateStr = expiresAt.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Argentina/Buenos_Aires",
  });

  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#092B4D;">Tu plan está activo</h1>
    <p style="margin:0 0 20px;font-size:15px;color:#4a5568;line-height:1.7;">
      Hola <strong>${escapeHtml(providerName)}</strong>, activamos el plan <strong>${escapeHtml(planName)}</strong>. Está vigente hasta el <strong>${dateStr}</strong>.
    </p>
    <a href="${SITE}/prestador/plan" style="display:inline-block;background:#087F9D;color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 28px;border-radius:10px;">
      Ver mi plan
    </a>`;

  return getResend().emails.send({
    from: FROM,
    to,
    subject: `Tu plan ${planName} está activo hasta el ${dateStr}`,
    html: baseTemplate("Plan activado", body),
  });
}

export async function sendExpiryWarningEmail({
  to,
  providerName,
  planName,
  expiresAt,
}: {
  to: string;
  providerName: string;
  planName: string;
  expiresAt: Date;
}) {
  const dateStr = expiresAt.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#092B4D;">Tu plan vence pronto</h1>
    <p style="margin:0 0 20px;font-size:15px;color:#4a5568;line-height:1.7;">
      Hola <strong>${escapeHtml(providerName)}</strong>, te avisamos que tu plan <strong>${escapeHtml(planName)}</strong> vence el <strong>${dateStr}</strong>.
    </p>
    <p style="margin:0 0 24px;font-size:15px;color:#4a5568;line-height:1.7;">
      Para que tus publicaciones sigan activas, renovalo antes de esa fecha.
    </p>
    <a href="${SITE}/prestador/plan" style="display:inline-block;background:#FF991F;color:#092B4D;font-size:14px;font-weight:700;text-decoration:none;padding:12px 28px;border-radius:10px;">
      Renovar mi plan
    </a>`;

  return getResend().emails.send({
    from: FROM,
    to,
    subject: `Tu plan ${planName} vence el ${dateStr}`,
    html: baseTemplate("Tu plan vence pronto", body),
  });
}
