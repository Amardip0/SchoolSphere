import nodemailer from "nodemailer";
import crypto from "crypto";

export const otpHash = otp => crypto.createHash("sha256").update(otp).digest("hex");
export const makeOtp = () => String(crypto.randomInt(100000, 1000000));

function senderForRole(role = "default") {
  const defaultFrom = process.env.MAIL_FROM || "SchoolSphere <noreply@amardip.me>";
  const byRole = {
    admin: process.env.MAIL_FROM_ADMIN || defaultFrom,
    teacher: process.env.MAIL_FROM_TEACHER || defaultFrom,
    student: process.env.MAIL_FROM_STUDENT || defaultFrom,
    parent: process.env.MAIL_FROM_PARENT || defaultFrom,
    admissions: process.env.MAIL_FROM_ADMISSIONS || defaultFrom,
    default: defaultFrom,
  };
  return byRole[role] || defaultFrom;
}

export async function sendMail({ to, subject, text, html, role = "default" }) {
  if (!to) return false;
  const from = senderForRole(role);
  const resendKey = process.env.RESEND_API_KEY?.trim();

  if (resendKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: Array.isArray(to) ? to : [to],
          subject,
          text,
          html: html || `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#1f2937">${text.replace(/\n/g, "<br/>")}</div>`,
        }),
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        console.error(`[RESEND] Failed (${response.status}): ${detail}`);
        return false;
      }
      return true;
    } catch (error) {
      console.error("[RESEND] Error:", error.message);
      return false;
    }
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.warn(`[DEV MAIL] (${role}) To: ${to} | Subject: ${subject}\n${text}`);
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: SMTP_SECURE === "true",
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });
  return true;
}

export async function sendOtp(email, otp, purpose, role = "default") {
  const subject = `SchoolSphere ${purpose} code`;
  const text = `Your SchoolSphere ${purpose.toLowerCase()} code is ${otp}. It expires in 10 minutes. If you did not request this, ignore this email.`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px">
      <h2 style="margin:0 0 8px;color:#111827">SchoolSphere ERP</h2>
      <p style="color:#4b5563;margin:0 0 18px">${purpose}</p>
      <div style="font-size:28px;font-weight:800;letter-spacing:6px;background:#f3f4f6;padding:14px 18px;border-radius:10px;text-align:center;color:#4f46e5">${otp}</div>
      <p style="color:#6b7280;font-size:13px;margin:18px 0 0">This code expires in 10 minutes. If you did not request this, you can safely ignore this email.</p>
    </div>`;
  return sendMail({ to: email, subject, text, html, role });
}

export async function sendWelcomeEmail({ name, email, role, loginPath }) {
  const portalUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}${loginPath}`;
  const subject = `Welcome to SchoolSphere ${role[0].toUpperCase() + role.slice(1)} Portal`;
  const text = `Hello ${name},\n\nYour ${role} account for SchoolSphere ERP is ready.\nEmail: ${email}\nSign in: ${portalUrl}\n\nRegards,\nSchoolSphere Team`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px">
      <h2 style="margin:0 0 8px;color:#111827">Welcome to SchoolSphere ERP</h2>
      <p style="color:#374151">Hello <b>${name}</b>, your <b>${role}</b> account is ready.</p>
      <p style="color:#4b5563;font-size:14px">Email: <b>${email}</b></p>
      <a href="${portalUrl}" style="display:inline-block;margin-top:12px;padding:10px 16px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:8px;font-weight:700">Open ${role[0].toUpperCase() + role.slice(1)} Portal</a>
    </div>`;
  return sendMail({ to: email, subject, text, html, role });
}
