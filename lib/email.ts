import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = "De Boca en Boca <noreply@debocaenboca.com.ar>";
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
      <h1 style="color: #fff; font-size: 1.5rem; margin: 0; font-family: Georgia, serif;">De Boca en Boca</h1>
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
      <p style="font-size: 0.75rem; color: #94a3b8; margin: 0;">De Boca en Boca · Directorio de profesionales de CABA</p>
    </div>
  </div>
</body>
</html>`,
  });
}
