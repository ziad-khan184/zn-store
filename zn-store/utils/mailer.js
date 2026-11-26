// ZN STORE - email sender (SMTP via nodemailer)
// If SMTP isn't configured, emails are printed to the server console instead (handy for local dev).
const nodemailer = require("nodemailer");

let transporter = null;
if (process.env.SMTP_HOST) {
  const port = Number(process.env.SMTP_PORT || 587);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
  });
}

async function sendMail({ to, subject, html, text }) {
  if (!transporter) {
    console.log(`\n📧 [DEV EMAIL - SMTP not configured]\nTo: ${to}\nSubject: ${subject}\n${text}\n`);
    return;
  }
  await transporter.sendMail({ from: process.env.MAIL_FROM || "ZN STORE <no-reply@znstore.com>", to, subject, html, text });
}

function resetEmail(name, link) {
  const text = `Hi ${name},\n\nWe received a request to reset your ZN STORE password.\nOpen this link to choose a new one (valid for 30 minutes):\n${link}\n\nIf you didn't ask for this, you can ignore this email - your password won't change.\n\n- ZN STORE`;
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:32px;background:#fafaf8;color:#111">
    <h1 style="font-family:Georgia,serif;letter-spacing:4px;margin:0 0 24px">ZN <span style="color:#c8a165">STORE</span></h1>
    <p>Hi ${name},</p>
    <p>We received a request to reset your password. Click the button below to choose a new one. This link is valid for <b>30 minutes</b>.</p>
    <p style="text-align:center;margin:32px 0">
      <a href="${link}" style="background:#111;color:#fff;padding:14px 32px;border-radius:999px;text-decoration:none;font-weight:bold">Reset Password</a>
    </p>
    <p style="font-size:13px;color:#666">Or paste this link into your browser:<br><a href="${link}" style="color:#a8834a;word-break:break-all">${link}</a></p>
    <p style="font-size:13px;color:#666">If you didn't request this, ignore this email - your password won't change.</p>
  </div>`;
  return { subject: "Reset your ZN STORE password", text, html };
}

// ---------- Order emails ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => "$" + Number(n).toFixed(2);
const shell = (inner) => `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:32px;background:#fafaf8;color:#111">
    <h1 style="font-family:Georgia,serif;letter-spacing:4px;margin:0 0 24px">ZN <span style="color:#c8a165">STORE</span></h1>
    ${inner}
    <p style="font-size:12px;color:#999;margin-top:32px;border-top:1px solid #e8e6e1;padding-top:16px">
      Questions? Just reply to this email or contact support@znstore.com.<br>© ZN STORE</p>
  </div>`;

function itemsTable(order) {
  const rows = order.items.map(i => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #eee">
        ${/^https:\/\//.test(i.image) ? `<img src="${esc(i.image)}" width="48" height="60" style="object-fit:cover;border-radius:6px;vertical-align:middle;margin-right:10px">` : ""}
        <b>${esc(i.name)}</b><br><span style="color:#777;font-size:13px">Size ${esc(i.size)} × ${i.qty}</span>
      </td>
      <td style="padding:10px 0;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${money(i.price * i.qty)}</td>
    </tr>`).join("");
  return `
    <table width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;margin:16px 0">
      ${rows}
      <tr><td style="padding:8px 0;color:#777">Subtotal</td><td style="text-align:right">${money(order.subtotal)}</td></tr>
      <tr><td style="padding:4px 0;color:#777">Shipping</td><td style="text-align:right">${order.shipping ? money(order.shipping) : "Free"}</td></tr>
      <tr><td style="padding:10px 0;font-weight:bold;font-size:16px;border-top:2px solid #111">Total</td>
          <td style="padding:10px 0;font-weight:bold;font-size:16px;border-top:2px solid #111;text-align:right">${money(order.total)}</td></tr>
    </table>`;
}
const itemsText = (o) => o.items.map(i => `- ${i.name} (${i.size}) x${i.qty}  ${money(i.price * i.qty)}`).join("\n") +
  `\nSubtotal: ${money(o.subtotal)}\nShipping: ${o.shipping ? money(o.shipping) : "Free"}\nTotal: ${money(o.total)}`;

const STATUS_COPY = {
  confirmed: { subject: "Order confirmed", head: "Thanks for your order!", body: "We've received your order and are getting it ready." },
  paid:      { subject: "Payment received", head: "Payment received — thank you!", body: "Your payment was successful. We're preparing your order now." },
  shipped:   { subject: "Your order is on the way", head: "Your order has shipped 🚚", body: "Good news — your order is on its way to you." },
  delivered: { subject: "Your order was delivered", head: "Delivered ✓", body: "Your order has been delivered. We hope you love it! If you have a moment, leave a review on the product page." },
  cancelled: { subject: "Your order was cancelled", head: "Order cancelled", body: "Your order has been cancelled. If you paid online, any charge will be refunded to your original payment method. If this wasn't expected, please contact us." }
};

function orderEmail(order, kind) {
  const c = STATUS_COPY[kind] || STATUS_COPY.confirmed;
  const payNote = kind === "confirmed" && order.paymentMethod === "manual" ? "<p style=\"color:#777;font-size:13px\">Payment: pay on delivery.</p>" : "";
  const html = shell(`
    <h2 style="font-family:Georgia,serif;margin:0 0 8px">${c.head}</h2>
    <p>Hi ${esc(order.customer.name)},</p>
    <p>${c.body}</p>
    <p style="background:#fff;border:1px solid #e8e6e1;border-radius:10px;padding:12px 16px;font-size:14px">
      <b>Order:</b> ${esc(order.orderNo)}<br>
      <b>Date:</b> ${new Date(order.createdAt).toDateString()}<br>
      <b>Ship to:</b> ${esc(order.customer.address)}</p>
    ${itemsTable(order)}${payNote}`);
  const text = `${c.head}\n\nHi ${order.customer.name},\n${c.body}\n\nOrder: ${order.orderNo}\nShip to: ${order.customer.address}\n\n${itemsText(order)}\n\n- ZN STORE`;
  return { subject: `${c.subject} · ${order.orderNo}`, html, text };
}

// Fire-and-forget: an email problem must never break checkout
function sendOrderEmail(order, kind) {
  if (!order?.customer?.email) return;
  sendMail({ to: order.customer.email, ...orderEmail(order, kind) })
    .catch(e => console.error(`Order email (${kind}) failed for ${order.orderNo}:`, e.message));
  const admin = process.env.ADMIN_EMAIL;
  if (admin && (kind === "confirmed" || kind === "paid")) {
    sendMail({
      to: admin, subject: `🛍 New order ${order.orderNo} · ${money(order.total)}`,
      text: `New order from ${order.customer.name} <${order.customer.email}>\n\n${itemsText(order)}`,
      html: shell(`<h2 style="font-family:Georgia,serif">New order ${esc(order.orderNo)}</h2><p>From ${esc(order.customer.name)} &lt;${esc(order.customer.email)}&gt;</p>${itemsTable(order)}`)
    }).catch(e => console.error("Admin order email failed:", e.message));
  }
}

module.exports = { sendMail, resetEmail, sendOrderEmail };
