import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = "De boca a boca <noreply@debocaenboca.com.ar>";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export async function sendReviewVerificationEmail({
  to,
  token,
  profesionalName,
  rating,
}: {
  to: string;
  token: string;
  profesionalName: string;
  rating: number;
}) {
  const verificationUrl = `${APP_URL}/api/reviews/verify?token=${token}`;
  const stars = "★".repeat(rating) + "☆".repeat(5 - rating);

  if (!resend) {
    // Dev mode: log to console instead of sending
    console.log("\n📧 [EMAIL - DEV MODE]");
    console.log(`   To: ${to}`);
    console.log(`   Subject: Confirmá tu reseña de ${profesionalName}`);
    console.log(`   Verification URL: ${verificationUrl}\n`);
    return;
  }

  await resend.emails.send({
    from: FROM,
    to,
    subject: `Confirmá tu reseña de ${profesionalName}`,
    html: `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"></head>
<body style="font-family: 'DM Sans', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 40px 16px;">
  <div style="max-width: 520px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
    <div style="background: #0f2d52; padding: 32px; text-align: center;">
      <h1 style="color: #fff; font-size: 1.5rem; margin: 0; font-family: Georgia, serif;">De boca a boca</h1>
      <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 0.9375rem;">Confirmá tu reseña</p>
    </div>
    <div style="padding: 32px;">
      <p style="font-size: 1rem; color: #1e293b; margin-bottom: 8px;">
        Escribiste una reseña de <strong>${profesionalName}</strong>:
      </p>
      <p style="font-size: 1.5rem; color: #f59e0b; margin: 0 0 24px; letter-spacing: 2px;">${stars}</p>
      <p style="font-size: 0.9375rem; color: #475569; margin-bottom: 28px; line-height: 1.6;">
        Hacé click en el botón de abajo para confirmar y publicar tu reseña. Si no enviaste esta reseña, ignorá este email.
      </p>
      <div style="text-align: center; margin-bottom: 28px;">
        <a href="${verificationUrl}"
           style="display: inline-block; padding: 14px 32px; background: #2563eb; color: #fff; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 1rem;">
          Confirmar mi reseña
        </a>
      </div>
      <p style="font-size: 0.8125rem; color: #94a3b8; text-align: center; margin: 0;">
        O copiá este link: <a href="${verificationUrl}" style="color: #2563eb;">${verificationUrl}</a>
      </p>
    </div>
    <div style="padding: 16px 32px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
      <p style="font-size: 0.75rem; color: #94a3b8; margin: 0;">De boca a boca · Directorio de profesionales de CABA</p>
    </div>
  </div>
</body>
</html>`,
  });
}

/** Invita a un profesional recomendado por un vecino a registrarse en el directorio. */
export async function sendCommunitySuggestionEmail({
  to,
  professionalName,
  neighborName,
}: {
  to: string;
  professionalName: string;
  neighborName: string;
}) {
  const registerUrl = `${APP_URL}/registrar/oficio`;

  if (!resend) {
    console.log("\n📧 [EMAIL - DEV MODE] community suggestion");
    console.log(`   To: ${to}`);
    console.log(`   Subject: Te recomendaron en De boca a boca`);
    console.log(`   Register URL: ${registerUrl}\n`);
    return;
  }

  await resend.emails.send({
    from: FROM,
    to,
    subject: `${neighborName} te recomendó en De boca a boca`,
    html: `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"></head>
<body style="font-family: 'DM Sans', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 40px 16px;">
  <div style="max-width: 520px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
    <div style="background: #0f2d52; padding: 32px; text-align: center;">
      <h1 style="color: #fff; font-size: 1.5rem; margin: 0; font-family: Georgia, serif;">De boca a boca</h1>
      <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 0.9375rem;">Te recomendaron</p>
    </div>
    <div style="padding: 32px;">
      <p style="font-size: 1rem; color: #1e293b; margin-bottom: 12px;">
        Hola <strong>${escapeHtml(professionalName)}</strong>,
      </p>
      <p style="font-size: 0.9375rem; color: #475569; margin-bottom: 20px; line-height: 1.6;">
        Un vecino (<strong>${escapeHtml(neighborName)}</strong>) te sumó como profesional recomendado en nuestro directorio de CABA.
        Podés crear tu perfil gratuito para que más vecinos te encuentren y dejen reseñas.
      </p>
      <div style="text-align: center; margin-bottom: 24px;">
        <a href="${registerUrl}"
           style="display: inline-block; padding: 14px 32px; background: #2563eb; color: #fff; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 1rem;">
          Publicar mi oficio
        </a>
      </div>
      <p style="font-size: 0.8125rem; color: #94a3b8; text-align: center; margin: 0;">
        Si no conocés este mensaje, podés ignorarlo.
      </p>
    </div>
    <div style="padding: 16px 32px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
      <p style="font-size: 0.75rem; color: #94a3b8; margin: 0;">De boca a boca · Directorio de profesionales de CABA</p>
    </div>
  </div>
</body>
</html>`,
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Vecino: el profesional respondió a tu reseña. */
export async function sendProfessionalReplyNotificationEmail({
  to,
  professionalName,
  profileId,
}: {
  to: string;
  professionalName: string;
  profileId: number;
}) {
  const profileUrl = `${APP_URL}/oficio/${profileId}`;

  if (!resend) {
    console.log("\n📧 [EMAIL - DEV MODE] professional reply");
    console.log(`   To: ${to}`);
    console.log(`   Subject: ${professionalName} respondió a tu reseña`);
    console.log(`   URL: ${profileUrl}\n`);
    return;
  }

  await resend.emails.send({
    from: FROM,
    to,
    subject: `${professionalName.replace(/[\r\n]/g, " ").slice(0, 120)} respondió a tu reseña`,
    html: `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"></head>
<body style="font-family: 'DM Sans', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 40px 16px;">
  <div style="max-width: 520px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
    <div style="background: #0f2d52; padding: 32px; text-align: center;">
      <h1 style="color: #fff; font-size: 1.5rem; margin: 0; font-family: Georgia, serif;">De boca a boca</h1>
      <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 0.9375rem;">Nueva respuesta</p>
    </div>
    <div style="padding: 32px;">
      <p style="font-size: 1rem; color: #1e293b; margin-bottom: 16px; line-height: 1.6;">
        <strong>${escapeHtml(professionalName)}</strong> dejó una respuesta a tu reseña.
      </p>
      <div style="text-align: center; margin-bottom: 24px;">
        <a href="${profileUrl}"
           style="display: inline-block; padding: 14px 32px; background: #2563eb; color: #fff; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 1rem;">
          Ver en el perfil
        </a>
      </div>
      <p style="font-size: 0.8125rem; color: #94a3b8; text-align: center; margin: 0;">
        Podés desactivar este aviso en Preferencias de tu cuenta.
      </p>
    </div>
    <div style="padding: 16px 32px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
      <p style="font-size: 0.75rem; color: #94a3b8; margin: 0;">De boca a boca · Directorio de profesionales de CABA</p>
    </div>
  </div>
</body>
</html>`,
  });
}

export async function sendProfileApprovedEmail({
  to,
  displayName,
}: {
  to: string;
  displayName: string;
}) {
  const dashboardUrl = `${APP_URL}/dashboard`;

  if (!resend) {
    console.log("\n📧 [EMAIL - DEV MODE] profile approved");
    console.log(`   To: ${to}`);
    console.log(`   Subject: Tu perfil fue aprobado`);
    console.log(`   URL: ${dashboardUrl}\n`);
    return;
  }

  await resend.emails.send({
    from: FROM,
    to,
    subject: "Tu perfil en De boca a boca fue aprobado",
    html: `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"></head>
<body style="font-family: 'DM Sans', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 40px 16px;">
  <div style="max-width: 520px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
    <div style="background: #0f2d52; padding: 32px; text-align: center;">
      <h1 style="color: #fff; font-size: 1.5rem; margin: 0; font-family: Georgia, serif;">De boca a boca</h1>
      <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 0.9375rem;">Perfil aprobado</p>
    </div>
    <div style="padding: 32px;">
      <p style="font-size: 1rem; color: #1e293b; margin-bottom: 16px; line-height: 1.6;">
        Hola <strong>${escapeHtml(displayName)}</strong>,
      </p>
      <p style="font-size: 0.9375rem; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        Tu perfil de profesional ya está publicado. Los vecinos pueden encontrarte y dejarte reseñas.
      </p>
      <div style="text-align: center;">
        <a href="${dashboardUrl}"
           style="display: inline-block; padding: 14px 32px; background: #2563eb; color: #fff; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 1rem;">
          Ir al panel
        </a>
      </div>
    </div>
    <div style="padding: 16px 32px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
      <p style="font-size: 0.75rem; color: #94a3b8; margin: 0;">De boca a boca · Directorio de profesionales de CABA</p>
    </div>
  </div>
</body>
</html>`,
  });
}

export async function sendProfileRejectedEmail({
  to,
  displayName,
}: {
  to: string;
  displayName: string;
}) {
  const contactUrl = `${APP_URL}/`;

  if (!resend) {
    console.log("\n📧 [EMAIL - DEV MODE] profile rejected");
    console.log(`   To: ${to}\n`);
    return;
  }

  await resend.emails.send({
    from: FROM,
    to,
    subject: "Actualización sobre tu perfil en De boca a boca",
    html: `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"></head>
<body style="font-family: 'DM Sans', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 40px 16px;">
  <div style="max-width: 520px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
    <div style="background: #0f2d52; padding: 32px; text-align: center;">
      <h1 style="color: #fff; font-size: 1.5rem; margin: 0; font-family: Georgia, serif;">De boca a boca</h1>
    </div>
    <div style="padding: 32px;">
      <p style="font-size: 1rem; color: #1e293b; margin-bottom: 16px; line-height: 1.6;">
        Hola <strong>${escapeHtml(displayName)}</strong>,
      </p>
      <p style="font-size: 0.9375rem; color: #475569; margin-bottom: 24px; line-height: 1.6;">
        Por el momento no pudimos publicar tu perfil. Si creés que es un error, contactanos desde el sitio.
      </p>
      <div style="text-align: center;">
        <a href="${contactUrl}"
           style="display: inline-block; padding: 14px 32px; background: #2563eb; color: #fff; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 1rem;">
          Ir al inicio
        </a>
      </div>
    </div>
    <div style="padding: 16px 32px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
      <p style="font-size: 0.75rem; color: #94a3b8; margin: 0;">De boca a boca · Directorio de profesionales de CABA</p>
    </div>
  </div>
</body>
</html>`,
  });
}

/** Moderación: pedimos más datos al autor de la reseña (texto libre del admin). */
export async function sendReviewModerationMoreInfoEmail({
  to,
  professionalName,
  adminNote,
}: {
  to: string;
  professionalName: string;
  adminNote: string;
}) {
  if (!resend) {
    console.log("\n📧 [EMAIL - DEV MODE] moderation more info");
    console.log(`   To: ${to}`);
    console.log(`   Note: ${adminNote}\n`);
    return;
  }

  await resend.emails.send({
    from: FROM,
    to,
    subject: "Tu reseña en De boca a boca — necesitamos un dato más",
    html: `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"></head>
<body style="font-family: 'DM Sans', Arial, sans-serif; background: #f8fafc; margin: 0; padding: 40px 16px;">
  <div style="max-width: 520px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
    <div style="background: #0f2d52; padding: 32px; text-align: center;">
      <h1 style="color: #fff; font-size: 1.5rem; margin: 0; font-family: Georgia, serif;">De boca a boca</h1>
      <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 0.9375rem;">Moderación</p>
    </div>
    <div style="padding: 32px;">
      <p style="font-size: 0.9375rem; color: #475569; margin-bottom: 16px; line-height: 1.6;">
        Sobre tu reseña de <strong>${escapeHtml(professionalName)}</strong>:
      </p>
      <p style="font-size: 0.9375rem; color: #1e293b; margin-bottom: 16px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(adminNote)}</p>
      <p style="font-size: 0.8125rem; color: #94a3b8; margin: 0;">
        Respondé a este mensaje no responde al equipo; usá el contacto del sitio si necesitás ayuda.
      </p>
    </div>
    <div style="padding: 16px 32px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
      <p style="font-size: 0.75rem; color: #94a3b8; margin: 0;">De boca a boca</p>
    </div>
  </div>
</body>
</html>`,
  });
}
