/**
 * NexusPanel — Discord Automation Service
 *
 * Uses the Discord REST API directly (no discord.js needed on the website).
 * Set DISCORD_BOT_TOKEN + DISCORD_GUILD_ID + DISCORD_SALES_CHANNEL_ID in .env
 *
 * Features:
 *   1. Post sales embed to a log/sales channel
 *   2. Create a private "client-{username}" ticket channel for the new client
 */

const PLAN_LABELS = {
  starter:       { name: 'Starter Setup',   price: '399€',   emoji: '🟢' },
  pro:           { name: 'Pro Setup',        price: '899€',   emoji: '🟣' },
  premium:       { name: 'Premium Setup',    price: '1499€',  emoji: '⭐' },
  'starter-sub': { name: 'Starter Plan',     price: '29€/mo', emoji: '🔵' },
  'pro-sub':     { name: 'Pro Plan',         price: '59€/mo', emoji: '💜' },
  'elite-sub':   { name: 'Elite Plan',       price: '99€/mo', emoji: '👑' },
};

const BASE = 'https://discord.com/api/v10';

function headers() {
  return {
    'Authorization': `Bot ${process.env.DISCORD_BOT_TOKEN}`,
    'Content-Type': 'application/json',
    'User-Agent': 'NexusPanel/1.0',
  };
}

/**
 * Post a sales embed to the sales/log channel via webhook OR bot.
 * Uses DISCORD_WEBHOOK_URL if set (simpler), falls back to bot API.
 */
async function postSalesNotification({ plan, email, sessionId, amount, currency, mode }) {
  const p = PLAN_LABELS[plan] || { name: plan, price: '—', emoji: '💳' };
  const amountStr = amount ? `${(amount / 100).toFixed(2)} ${(currency || 'EUR').toUpperCase()}` : p.price;

  const embed = {
    title: `${p.emoji} New Client — ${p.name}`,
    color: 0x7c3aed,
    fields: [
      { name: '📦 Plan',     value: `\`${p.name}\``,  inline: true },
      { name: '💰 Amount',   value: `\`${amountStr}\``, inline: true },
      { name: '🔄 Mode',     value: `\`${mode || 'payment'}\``, inline: true },
      { name: '📧 Email',    value: email ? `\`${email}\`` : '*Not provided*', inline: false },
      { name: '🔑 Session',  value: `\`${sessionId}\``, inline: false },
    ],
    footer: { text: 'NexusPanel — Automated Sales Alert' },
    timestamp: new Date().toISOString(),
  };

  // Option 1: Webhook URL (simplest)
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'NexusPanel Sales',
          embeds: [embed],
        }),
      });
      if (!res.ok) console.error('[Discord] Webhook failed:', res.status);
      else console.log('[Discord] Sales notification sent via webhook.');
    } catch (e) {
      console.error('[Discord] Webhook error:', e.message);
    }
    return;
  }

  // Option 2: Bot API — post to DISCORD_SALES_CHANNEL_ID
  const token = process.env.DISCORD_BOT_TOKEN;
  const channelId = process.env.DISCORD_SALES_CHANNEL_ID;
  if (!token || !channelId) return;

  try {
    const res = await fetch(`${BASE}/channels/${channelId}/messages`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ embeds: [embed] }),
    });
    if (!res.ok) console.error('[Discord] Bot post failed:', res.status, await res.text());
    else console.log('[Discord] Sales notification sent via bot.');
  } catch (e) {
    console.error('[Discord] Bot post error:', e.message);
  }
}

/**
 * Create a private ticket channel for the new client.
 * Requires: DISCORD_BOT_TOKEN, DISCORD_GUILD_ID, DISCORD_STAFF_ROLE_ID
 */
async function createClientTicketChannel({ email, plan, sessionId }) {
  const token = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;
  const staffRoleId = process.env.DISCORD_STAFF_ROLE_ID;
  const categoryId = process.env.DISCORD_TICKETS_CATEGORY_ID; // optional

  if (!token || !guildId) {
    console.log('[Discord] Ticket channel skipped — DISCORD_BOT_TOKEN or DISCORD_GUILD_ID not set.');
    return;
  }

  const p = PLAN_LABELS[plan] || { name: plan };
  // Sanitize email for channel name: "user@example.com" → "client-user-example-com"
  const safeEmail = email
    ? 'client-' + email.replace(/[@.]/g, '-').replace(/[^a-z0-9-]/gi, '').toLowerCase().slice(0, 32)
    : `client-${sessionId.slice(-8)}`;

  // Build permission overwrites
  const permissionOverwrites = [
    // @everyone — deny view
    { id: guildId, type: 0, deny: '1024' },
  ];
  if (staffRoleId) {
    // Staff role — allow view + send
    permissionOverwrites.push({ id: staffRoleId, type: 0, allow: '3072' });
  }

  const body = {
    name: safeEmail,
    type: 0, // GUILD_TEXT
    topic: `Client ticket — ${p.name} | Session: ${sessionId}`,
    ...(categoryId && { parent_id: categoryId }),
    permission_overwrites: permissionOverwrites,
  };

  try {
    const res = await fetch(`${BASE}/guilds/${guildId}/channels`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      console.error('[Discord] Failed to create ticket channel:', res.status, await res.text());
      return;
    }

    const channel = await res.json();
    console.log(`[Discord] Ticket channel created: #${channel.name} (${channel.id})`);

    // Post welcome message in the new channel
    await fetch(`${BASE}/channels/${channel.id}/messages`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        embeds: [{
          title: '👋 Welcome to NexusPanel!',
          description: `Thank you for your purchase of **${p.name}**.\n\nOur team will join this channel shortly to begin your setup. Please have your Discord server ready!\n\n**Session ID:** \`${sessionId}\``,
          color: 0x7c3aed,
          footer: { text: 'NexusPanel — Automated Onboarding' },
          timestamp: new Date().toISOString(),
        }],
      }),
    });

  } catch (e) {
    console.error('[Discord] createClientTicketChannel error:', e.message);
  }
}

module.exports = { postSalesNotification, createClientTicketChannel };
