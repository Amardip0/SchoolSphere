import { NotificationLog, Notification } from "../models.js";
import { sendMail } from "../mailer.js";

function getSmsMode() {
  return (process.env.SMS_MODE || "mock").trim().toLowerCase();
}

async function logDelivery({ channel, recipient, message, status, event, meta = {} }) {
  try {
    await NotificationLog.create({
      channel,
      recipient: String(recipient || "unknown"),
      message,
      status,
      event,
      meta,
    });
  } catch (err) {
    console.error("[ALERT LOG]", err.message);
  }
}

async function sendSmsGateway(phone, message, channel = "sms") {
  const mode = getSmsMode();
  if (!phone) return { status: "skipped", reason: "No phone number" };

  if (mode === "fast2sms" && process.env.FAST2SMS_API_KEY) {
    try {
      const response = await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: {
          authorization: process.env.FAST2SMS_API_KEY.trim(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          route: "q",
          message,
          language: "english",
          flash: 0,
          numbers: String(phone).replace(/\D/g, "").slice(-10),
        }),
      });
      return { status: response.ok ? "sent" : "failed", provider: "fast2sms" };
    } catch (err) {
      return { status: "failed", provider: "fast2sms", reason: err.message };
    }
  }

  if (mode === "twilio" && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    try {
      const sid = process.env.TWILIO_ACCOUNT_SID.trim();
      const token = process.env.TWILIO_AUTH_TOKEN.trim();
      const auth = Buffer.from(`${sid}:${token}`).toString("base64");
      const from =
        channel === "whatsapp"
          ? process.env.TWILIO_WHATSAPP_FROM || "whatsapp:+14155238886"
          : process.env.TWILIO_SMS_FROM || process.env.TWILIO_WHATSAPP_FROM || "";
      const to = channel === "whatsapp" ? `whatsapp:${phone}` : String(phone);
      const body = new URLSearchParams({ From: from, To: to, Body: message });
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: "POST",
        headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      return { status: response.ok ? "sent" : "failed", provider: "twilio" };
    } catch (err) {
      return { status: "failed", provider: "twilio", reason: err.message };
    }
  }

  console.info(`[MOCK ${channel.toUpperCase()}] To: ${phone} | ${message}`);
  return { status: "mocked", provider: "mock" };
}

export async function triggerAlert({
  userIds = [],
  email = "",
  phone = "",
  title,
  message,
  event = "general",
  role = "default",
  channels = ["in-app", "email", "sms", "whatsapp"],
}) {
  const results = [];

  if (channels.includes("in-app") && userIds.length) {
    const unique = [...new Set(userIds.map(String).filter(Boolean))];
    if (unique.length) {
      await Notification.insertMany(unique.map(user => ({ user, title, message })));
      await logDelivery({
        channel: "in-app",
        recipient: `${unique.length} user(s)`,
        message: `${title}: ${message}`,
        status: "sent",
        event,
      });
      results.push({ channel: "in-app", status: "sent" });
    }
  }

  if (channels.includes("email") && email) {
    const ok = await sendMail({ to: email, subject: `Chetwode Crest Academy · ${title}`, text: message, role });
    await logDelivery({
      channel: "email",
      recipient: email,
      message: `${title}: ${message}`,
      status: ok ? "sent" : "mocked",
      event,
    });
    results.push({ channel: "email", status: ok ? "sent" : "mocked" });
  }

  if (channels.includes("sms") && phone) {
    const res = await sendSmsGateway(phone, `Chetwode Crest Academy: ${message}`, "sms");
    await logDelivery({ channel: "sms", recipient: phone, message, status: res.status, event, meta: res });
    results.push({ channel: "sms", status: res.status });
  }

  if (channels.includes("whatsapp") && phone) {
    const res = await sendSmsGateway(phone, `Chetwode Crest Academy: ${message}`, "whatsapp");
    await logDelivery({ channel: "whatsapp", recipient: phone, message, status: res.status, event, meta: res });
    results.push({ channel: "whatsapp", status: res.status });
  }

  return results;
}
