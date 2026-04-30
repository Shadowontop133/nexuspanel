/**
 * NexusPanel — SQLite Database (sql.js — pure JavaScript, no compilation needed)
 *
 * Payments are stored in db/payments.db (binary SQLite file).
 * sql.js loads it into memory, writes back on every change.
 */

const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'payments.db');

let db = null;
let SQL = null;

/**
 * Initialize sql.js and load/create the database.
 * Call this once at server startup.
 */
async function initDB() {
  try {
    const initSqlJs = require('sql.js');
    SQL = await initSqlJs();

    // Load existing file or create a new DB
    if (fs.existsSync(DB_PATH)) {
      const fileBuffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(fileBuffer);
    } else {
      db = new SQL.Database();
    }

    // Create table if not exists
    db.run(`
      CREATE TABLE IF NOT EXISTS payments (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id    TEXT UNIQUE NOT NULL,
        plan          TEXT NOT NULL,
        amount        INTEGER NOT NULL,
        currency      TEXT NOT NULL DEFAULT 'eur',
        customer_email TEXT,
        status        TEXT NOT NULL DEFAULT 'pending',
        mode          TEXT NOT NULL DEFAULT 'payment',
        created_at    TEXT DEFAULT (datetime('now'))
      );
    `);

    _saveDB();
    console.log('[DB] SQLite initialized:', DB_PATH);
  } catch (err) {
    console.error('[DB] Failed to initialize database:', err.message);
    console.warn('[DB] Payments will NOT be persisted this session.');
  }
}

/**
 * Write the in-memory DB back to disk.
 */
function _saveDB() {
  if (!db) return;
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DB_PATH, buffer);
  } catch (err) {
    console.error('[DB] Failed to save database:', err.message);
  }
}

/**
 * Insert a new payment record.
 */
function insertPayment({ session_id, plan, amount, currency, customer_email, status, mode }) {
  if (!db) return;
  try {
    db.run(
      `INSERT OR IGNORE INTO payments (session_id, plan, amount, currency, customer_email, status, mode)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [session_id, plan, amount, currency || 'eur', customer_email || null, status || 'pending', mode || 'payment']
    );
    _saveDB();
  } catch (err) {
    console.error('[DB] insertPayment error:', err.message);
  }
}

/**
 * Update payment status by session_id.
 */
function updatePaymentStatus(session_id, status) {
  if (!db) return;
  try {
    db.run(`UPDATE payments SET status = ? WHERE session_id = ?`, [status, session_id]);
    _saveDB();
  } catch (err) {
    console.error('[DB] updatePaymentStatus error:', err.message);
  }
}

/**
 * Get all payments ordered by date.
 */
function getAllPayments() {
  if (!db) return [];
  try {
    const res = db.exec('SELECT * FROM payments ORDER BY created_at DESC');
    if (!res.length) return [];
    const { columns, values } = res[0];
    return values.map(row =>
      Object.fromEntries(columns.map((col, i) => [col, row[i]]))
    );
  } catch (err) {
    console.error('[DB] getAllPayments error:', err.message);
    return [];
  }
}

module.exports = { initDB, insertPayment, updatePaymentStatus, getAllPayments };
