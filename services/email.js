/**
 * NexusPanel — Email Service (nodemailer)
 * Sends confirmation emails after successful payment.
 *
 * Configure via .env:
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM
 *
 * Works with Gmail, Outlook, Brevo, Mailgun, etc.
 */

const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.warn('[Email] SMTP not configured — emails disabled.');
    return null;
  }
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_PORT === '465',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

const PLAN_LABELS = {
  starter:     { name: 'Starter Setup',      price: '399€',     type: 'one-time' },
  pro:         { name: 'Pro Setup',           price: '899€',     type: 'one-time' },
  premium:     { name: 'Premium Setup',       price: '1499€',    type: 'one-time' },
  'starter-sub': { name: 'Starter Plan',     price: '29€/mo',   type: 'monthly'  },
  'pro-sub':     { name: 'Pro Plan',          price: '59€/mo',   type: 'monthly'  },
  'elite-sub':   { name: 'Elite Plan',        price: '99€/mo',   type: 'monthly'  },
};

/**
 * Send a payment confirmation email to the customer.
 */
async function sendConfirmationEmail({ to, plan, sessionId }) {
  const t = getTransporter();
  if (!t || !to) return;

  const p = PLAN_LABELS[plan] || { name: plan, price: '—', type: 'one-time' };
  const discordLink = process.env.DISCORD_INVITE_URL || 'https://discord.gg/';
  const isSubscription = p.type === 'monthly';

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body { font-family: Arial, sans-serif; background: #0f0f1a; color: #e0dff5; margin: 0; padding: 0; }
  .wrap { max-width: 580px; margin: 40px auto; background: #141422; border-radius: 16px; overflow: hidden; border: 1px solid rgba(124,58,237,0.2); }
  .header { background: linear-gradient(135deg, #7c3aed, #a855f7); padding: 40px 32px; text-align: center; }
  .header h1 { color: #fff; margin: 0; font-size: 1.6rem; }
  .header p { color: rgba(255,255,255,0.85); margin: 8px 0 0; }
  .body { padding: 36px 32px; }
  .plan-box { background: rgba(124,58,237,0.1); border: 1px solid rgba(124,58,237,0.25); border-radius: 12px; padding: 20px 24px; margin: 24px 0; }
  .plan-box .label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; color: #a78bfa; font-weight: 700; }
  .plan-box .name { font-size: 1.3rem; font-weight: 800; color: #f1f0f8; margin: 4px 0; }
  .plan-box .price { font-size: 1rem; color: #c084fc; }
  .steps { margin: 28px 0; }
  .step { display: flex; align-items: flex-start; gap: 14px; margin-bottom: 16px; }
  .step-num { width: 28px; height: 28px; border-radius: 50%; background: rgba(124,58,237,0.2); border: 1px solid rgba(124,58,237,0.3); color: #c084fc; font-weight: 700; font-size: 0.8rem; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .step-text strong { display: block; color: #f1f0f8; font-size: 0.9rem; }
  .step-text span { font-size: 0.83rem; color: #8b87a8; }
  .btn-discord { display: inline-block; background: #5865F2; color: #fff; text-decoration: none; padding: 14px 28px; border-radius: 10px; font-weight: 700; margin-top: 8px; }
  .footer { padding: 20px 32px; border-top: 1px solid rgba(255,255,255,0.06); font-size: 0.78rem; color: #5a5678; }
  .ref { font-size: 0.72rem; color: #5a5678; margin-top: 20px; }
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <h1>🎉 Payment Successful</h1>
    <p>Your NexusPanel setup has started</p>
  </div>
  <div class="body">
    <p>Thank you for choosing NexusPanel. Your payment has been confirmed and our team will be in touch shortly to begin your setup.</p>

    <div class="plan-box">
      <div class="label">Your Plan</div>
      <div class="name">${p.name}</div>
      <div class="price">${p.price} &mdash; ${isSubscription ? 'Billed monthly, cancel anytime' : 'One-time payment'}</div>
    </div>

    <div class="steps">
      <strong style="font-size:0.8rem;text-transform:uppercase;letter-spacing:.08em;color:#a78bfa">What happens next</strong>
      <br><br>
      <div class="step">
        <div class="step-num">1</div>
        <div class="step-text">
          <strong>We contact you on Discord</strong>
          <span>Our team will reach out within 2–4 hours to confirm your order and get started.</span>
        </div>
      </div>
      <div class="step">
        <div class="step-num">2</div>
        <div class="step-text">
          <strong>You grant server access</strong>
          <span>Temporarily grant admin access so we can install and configure everything.</span>
        </div>
      </div>
      <div class="step">
        <div class="step-num">3</div>
        <div class="step-text">
          <strong>Setup complete — you go live</strong>
          <span>We walk you through your dashboard and hand everything over to you.</span>
        </div>
      </div>
    </div>

    <p style="margin-bottom:8px">Join our Discord server to connect with our team and get started immediately:</p>
    <a href="${discordLink}" class="btn-discord">🎮 Join our Discord Server</a>

    <p class="ref">Order reference: <code>${sessionId}</code></p>
  </div>
  <div class="footer">
    © 2026 NexusPanel. If you have any questions, reply to this email or contact us on Discord.<br>
    This email was sent because you made a purchase on nexuspanel.app.
  </div>
</div>
</body>
</html>`;

  try {
    await t.sendMail({
      from: `"NexusPanel" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to,
      subject: `✅ Your NexusPanel setup has started — ${p.name}`,
      html,
      text: `Thank you for purchasing ${p.name} (${p.price}). Our team will contact you on Discord within 2-4 hours. Join us at: ${discordLink} — Order ref: ${sessionId}`,
    });
    console.log(`[Email] Confirmation sent to ${to}`);
  } catch (err) {
    console.error('[Email] Failed to send:', err.message);
  }
}

module.exports = { sendConfirmationEmail };
