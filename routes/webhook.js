/**
 * NexusPanel — Stripe Webhook Handler
 * POST /api/stripe/webhook
 *
 * Validates Stripe signature → handles events → runs automation:
 *   ✅ Log to SQLite
 *   ✅ Discord sales notification
 *   ✅ Create private Discord ticket channel
 *   ✅ Send customer confirmation email
 */

const express = require('express');
const router = express.Router();
const Stripe = require('stripe');
const { insertPayment } = require('../db/database');
const { postSalesNotification, createClientTicketChannel } = require('../services/discord');
const { sendConfirmationEmail } = require('../services/email');

let stripe;
try {
  stripe = Stripe(process.env.STRIPE_SECRET_KEY);
} catch (e) {
  console.error('[Webhook] Failed to initialize Stripe:', e.message);
}

// ─── WEBHOOK ROUTE ────────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  if (!stripe) return res.status(500).json({ error: 'Stripe not initialized.' });

  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error('[Webhook] STRIPE_WEBHOOK_SECRET is not set!');
    return res.status(500).json({ error: 'Webhook secret not configured.' });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('[Webhook] Signature validation failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  console.log(`[Webhook] Event: ${event.type}`);

  switch (event.type) {

    case 'checkout.session.completed': {
      const session = event.data.object;
      const plan      = session.metadata?.plan || 'unknown';
      const email     = session.customer_details?.email || session.customer_email || null;
      const amount    = session.amount_total || 0;
      const currency  = session.currency || 'eur';
      const mode      = session.mode || 'payment';

      console.log(`[Webhook] ✅ Payment: ${plan} | ${amount / 100}€ | ${email || 'no email'}`);

      // 1. Save to SQLite
      try {
        insertPayment({ session_id: session.id, plan, amount, currency, customer_email: email, status: 'completed', mode });
        console.log('[DB] Payment logged:', session.id);
      } catch (e) { console.error('[DB]', e.message); }

      // 2. Discord sales notification + ticket channel (non-blocking)
      postSalesNotification({ plan, email, sessionId: session.id, amount, currency, mode })
        .catch(e => console.error('[Discord]', e.message));

      createClientTicketChannel({ email, plan, sessionId: session.id })
        .catch(e => console.error('[Discord Ticket]', e.message));

      // 3. Email confirmation to customer
      if (email) {
        sendConfirmationEmail({ to: email, plan, sessionId: session.id })
          .catch(e => console.error('[Email]', e.message));
      }

      break;
    }

    case 'checkout.session.expired': {
      const session = event.data.object;
      console.log(`[Webhook] ⏱ Expired: ${session.id}`);
      try {
        insertPayment({
          session_id: session.id,
          plan: session.metadata?.plan || 'unknown',
          amount: session.amount_total || 0,
          currency: session.currency || 'eur',
          customer_email: session.customer_details?.email || null,
          status: 'expired',
          mode: session.mode || 'payment',
        });
      } catch (_) {}
      break;
    }

    case 'invoice.payment_succeeded': {
      const inv = event.data.object;
      console.log(`[Webhook] 🔄 Subscription renewal: ${inv.id} | ${(inv.amount_paid / 100).toFixed(2)}€`);
      // Optionally notify Discord of renewal
      postSalesNotification({
        plan: 'subscription-renewal',
        email: inv.customer_email,
        sessionId: inv.id,
        amount: inv.amount_paid,
        currency: inv.currency,
        mode: 'subscription',
      }).catch(() => {});
      break;
    }

    case 'invoice.payment_failed': {
      const inv = event.data.object;
      console.warn(`[Webhook] ❌ Subscription payment failed: ${inv.id}`);
      break;
    }

    default:
      break;
  }

  res.json({ received: true });
});

module.exports = router;
