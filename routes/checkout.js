/**
 * NexusPanel — Stripe Checkout Routes
 * POST /api/checkout/:plan
 *
 * One-time setup: starter | pro | premium
 * Subscriptions:  starter-sub | pro-sub | elite-sub
 * Prices are ALWAYS defined server-side — never trust frontend.
 */

const express = require('express');
const router = express.Router();
const Stripe = require('stripe');
const rateLimit = require('express-rate-limit');

let stripe;
try {
  stripe = Stripe(process.env.STRIPE_SECRET_KEY);
} catch (e) {
  console.error('[Stripe] Failed to initialize Stripe:', e.message);
}

// ─── PLAN DEFINITIONS (server-side only) ────────────────────────────────────
const PLANS = {
  // ── One-time setup ──
  starter: {
    name: 'NexusPanel Starter Setup',
    description: 'Professional Discord bot setup: OAuth2 verification, anti-spam, auto-setup, basic logs. Full installation by our team.',
    amount: 39900,       // 399.00 EUR
    currency: 'eur',
    mode: 'payment',
  },
  pro: {
    name: 'NexusPanel Pro Setup',
    description: 'Full web dashboard + member/role management + anti-raid + advanced logs + giveaways + 30 days support.',
    amount: 89900,       // 899.00 EUR
    currency: 'eur',
    mode: 'payment',
  },
  premium: {
    name: 'NexusPanel Premium Setup',
    description: 'Enterprise-grade: custom branding, hosting setup, ticket system, custom features, priority support, 60 days.',
    amount: 149900,      // 1499.00 EUR
    currency: 'eur',
    mode: 'payment',
  },
  // ── Monthly subscriptions ──
  'starter-sub': {
    name: 'NexusPanel Starter Plan',
    description: 'Basic support, bug fixes, basic maintenance — billed monthly.',
    amount: 2900,        // 29.00 EUR/month
    currency: 'eur',
    mode: 'subscription',
  },
  'pro-sub': {
    name: 'NexusPanel Pro Plan',
    description: 'Priority support, updates & improvements, faster response time — billed monthly.',
    amount: 5900,        // 59.00 EUR/month
    currency: 'eur',
    mode: 'subscription',
  },
  'elite-sub': {
    name: 'NexusPanel Elite Plan',
    description: 'Full support, priority fixes, custom requests, direct Discord contact, premium service — billed monthly.',
    amount: 9900,        // 99.00 EUR/month
    currency: 'eur',
    mode: 'subscription',
  },
};

// ─── RATE LIMITER (5 attempts per IP per minute) ─────────────────────────────
const checkoutLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many payment requests. Please wait a moment and try again.' },
});

// ─── CHECKOUT SESSION CREATOR ─────────────────────────────────────────────────
async function createCheckoutSession(planKey, req, res) {
  if (!stripe) {
    return res.status(500).json({ error: 'Payment system is not configured. Contact us on Discord.' });
  }

  const plan = PLANS[planKey];
  if (!plan) {
    return res.status(404).json({ error: 'Plan not found.' });
  }

  const baseUrl = process.env.WEB_BASE_URL || 'http://localhost:3000';

  try {
    let sessionParams = {
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: plan.currency,
            unit_amount: plan.amount,
            product_data: {
              name: plan.name,
              description: plan.description,
              images: [],
            },
            ...(plan.mode === 'subscription' && {
              recurring: { interval: 'month' },
            }),
          },
          quantity: 1,
        },
      ],
      mode: plan.mode,
      success_url: `${baseUrl}/success.html?session_id={CHECKOUT_SESSION_ID}&plan=${planKey}`,
      cancel_url: `${baseUrl}/pricing.html?cancelled=true`,
      metadata: {
        plan: planKey,
        source: 'nexuspanel-website',
      },
      // Pre-fill customer email if available
      ...(req.body?.email && { customer_email: req.body.email }),
      // Allow promotion codes
      allow_promotion_codes: true,
    };

    const session = await stripe.checkout.sessions.create(sessionParams);

    // Log to console
    console.log(`[Checkout] Session created: ${session.id} | Plan: ${planKey} | Amount: ${plan.amount / 100}€`);

    res.json({ url: session.url, session_id: session.id });
  } catch (err) {
    console.error(`[Checkout] Error creating session for plan "${planKey}":`, err.message);
    res.status(500).json({ error: 'Failed to create checkout session. Please try again or contact us.' });
  }
}

// ─── ROUTES ──────────────────────────────────────────────────────────────────

// One-time setup
router.post('/starter',  checkoutLimiter, (req, res) => createCheckoutSession('starter',  req, res));
router.post('/pro',      checkoutLimiter, (req, res) => createCheckoutSession('pro',      req, res));
router.post('/premium',  checkoutLimiter, (req, res) => createCheckoutSession('premium',  req, res));
// Monthly subscriptions
router.post('/starter-sub', checkoutLimiter, (req, res) => createCheckoutSession('starter-sub', req, res));
router.post('/pro-sub',     checkoutLimiter, (req, res) => createCheckoutSession('pro-sub',     req, res));
router.post('/elite-sub',   checkoutLimiter, (req, res) => createCheckoutSession('elite-sub',   req, res));

module.exports = router;
