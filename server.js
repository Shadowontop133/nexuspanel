/**
 * NexusPanel — Express Server
 *
 * Serves static HTML files + Stripe payment API routes.
 * Run with: node server.js  (or: npm run dev)
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDB } = require('./db/database');

// Initialize database (non-blocking)
initDB();

const checkoutRoutes = require('./routes/checkout');
const webhookRoutes = require('./routes/webhook');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── WEBHOOK MUST COME BEFORE JSON PARSER ────────────────────────────────────
// Stripe requires the raw body to validate the signature
app.use('/api/stripe/webhook', express.raw({ type: 'application/json' }), webhookRoutes);

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.WEB_BASE_URL || '*',
  methods: ['GET', 'POST'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── STATIC FILES ─────────────────────────────────────────────────────────────
// Serve all HTML, CSS, JS files directly from the project root
app.use(express.static(path.join(__dirname)));

// ─── API ROUTES ───────────────────────────────────────────────────────────────
app.use('/api/checkout', checkoutRoutes);

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'NexusPanel Payment Server',
    stripe: !!process.env.STRIPE_SECRET_KEY,
    webhook: !!process.env.STRIPE_WEBHOOK_SECRET,
    timestamp: new Date().toISOString(),
  });
});

// ─── CATCH-ALL → INDEX ────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ─── START ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════════════╗');
  console.log('  ║       NexusPanel Payment Server          ║');
  console.log(`  ║  Running at http://localhost:${PORT}       ║`);
  console.log('  ╚══════════════════════════════════════════╝');
  console.log('');
  console.log(`  Stripe configured : ${process.env.STRIPE_SECRET_KEY ? '✅ Yes' : '❌ No — set STRIPE_SECRET_KEY in .env'}`);
  console.log(`  Webhook secret    : ${process.env.STRIPE_WEBHOOK_SECRET ? '✅ Yes' : '❌ No — set STRIPE_WEBHOOK_SECRET in .env'}`);
  console.log(`  Discord webhook   : ${process.env.DISCORD_WEBHOOK_URL ? '✅ Yes' : '⚠️  No (optional)'}`);
  console.log('');
  console.log('  API Routes:');
  console.log('  POST /api/checkout/starter');
  console.log('  POST /api/checkout/pro');
  console.log('  POST /api/checkout/premium');
  console.log('  POST /api/checkout/maintenance');
  console.log('  POST /api/stripe/webhook');
  console.log('  GET  /api/health');
  console.log('');
});

module.exports = app;
