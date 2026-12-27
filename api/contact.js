// Vercel serverless function: receives the MindfulWork contact form and emails it
// via Gmail (same setup as the constellations site).
// Env vars to set in Vercel:
//   GMAIL_USER          – the Gmail address that sends the message
//   GMAIL_APP_PASSWORD  – a Gmail "app password" for that account
//   CONTACT_TO          – comma-separated recipients (e.g. afmindfulwork@gmail.com)
const nodemailer = require("nodemailer");

const LIMITS = { nom: 100, email: 200, tel: 30, motif: 100, lang: 5, message: 3000 };
const LINK_RE = /(https?:\/\/|www\.|\[url|<a\s)/i;

// Only accept requests sent by the site's own pages (same host), whatever the domain.
function sameOrigin(req) {
  const src = req.headers.origin || req.headers.referer || "";
  try {
    return new URL(src).host === req.headers.host;
  } catch {
    return false;
  }
}

const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .slice(0, 5000);

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  if (!sameOrigin(req)) return res.status(403).json({ error: "forbidden" });

  let b;
  try {
    b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  } catch {
    return res.status(400).json({ error: "invalid" });
  }

  // Spam checks: hidden honeypot field filled, or form sent too fast to be human.
  // Answer "ok" so bots don't learn anything.
  if (b.site || Number(b.elapsed) < 3000) return res.status(200).json({ success: true });

  for (const [k, max] of Object.entries(LIMITS)) {
    if (String(b[k] ?? "").length > max) return res.status(400).json({ error: "too_long" });
  }
  if (["nom", "message", "tel", "motif"].some((k) => LINK_RE.test(String(b[k] ?? "")))) {
    return res.status(400).json({ error: "links" });
  }

  const email = String(b.email || "").trim();
  if (!b.nom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || b.consent !== "oui") {
    return res.status(400).json({ error: "Champs manquants" });
  }

  const rows = [
    ["Nom", b.nom], ["E-mail", email], ["Téléphone", b.tel || "—"],
    ["Demande", b.motif || "—"], ["Langue du site", b.lang === "en" ? "anglais" : "français"],
    ["Message", b.message || "—"], ["Consentement", "oui (case cochée)"],
  ].map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#5b4a8a;vertical-align:top"><b>${k}</b></td><td style="padding:4px 0;white-space:pre-wrap">${esc(v)}</td></tr>`).join("");

  try {
    await nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
    }).sendMail({
      from: `Site MindfulWork <${process.env.GMAIL_USER}>`,
      to: process.env.CONTACT_TO || process.env.GMAIL_USER,
      replyTo: email,
      subject: `Nouvelle demande MindfulWork : ${String(b.nom).slice(0, 80)}${b.motif ? " — " + String(b.motif).slice(0, 80) : ""}`,
      html: `<p>Nouvelle demande reçue depuis le site :</p><table>${rows}</table><p style="color:#999;font-size:12px">Répondez directement à cet e-mail pour écrire à la personne.</p>`,
    });
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("[contact] send failed:", err);
    return res.status(500).json({ error: "Envoi impossible" });
  }
};
