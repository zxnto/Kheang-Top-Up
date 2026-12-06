import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

mkdirSync(path.dirname(config.dbFile), { recursive: true });

export const db = new DatabaseSync(config.dbFile);
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS orders (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    token         TEXT NOT NULL UNIQUE,   -- secret id the customer's browser uses
    tran_id       TEXT NOT NULL UNIQUE,   -- PayWay tran_id, also the ROS LD ref
    player_id     INTEGER NOT NULL,
    nickname      TEXT,
    pack          TEXT NOT NULL,
    diamonds      INTEGER NOT NULL,
    amount_cents  INTEGER NOT NULL,       -- what the customer pays you
    cost_cents    INTEGER,                -- what ROS LD charges you
    status        TEXT NOT NULL,          -- pending | expired | paid | delivering | delivered | failed
    qr_image      TEXT,
    qr_string     TEXT,
    deeplink      TEXT,
    created       INTEGER NOT NULL,
    expires       INTEGER NOT NULL,
    paid_at       INTEGER,
    delivered_at  INTEGER,
    last_check    INTEGER NOT NULL DEFAULT 0,
    attempts      INTEGER NOT NULL DEFAULT 0,
    apv           TEXT,
    rosld_order_id INTEGER,
    error         TEXT
  );
  CREATE INDEX IF NOT EXISTS orders_status ON orders(status);

  -- Sellers unlock the store with a secret key and pay each order with ABA KHQR.
  CREATE TABLE IF NOT EXISTS sellers (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    key_hash      TEXT NOT NULL UNIQUE,   -- sha256 of the key; the key itself is never stored
    key_hint      TEXT NOT NULL,          -- last 4 characters, to recognise it
    discount_pct  INTEGER NOT NULL DEFAULT 0,  -- % off the ROS LD store price
    balance_cents INTEGER NOT NULL DEFAULT 0,  -- old prepaid balance, no longer used
    active        INTEGER NOT NULL DEFAULT 1,
    created       INTEGER NOT NULL,
    last_used     INTEGER
  );
  -- Old prepaid-balance history (no longer used; kept so older databases still open).
  CREATE TABLE IF NOT EXISTS seller_ledger (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id     INTEGER NOT NULL REFERENCES sellers(id),
    type          TEXT NOT NULL,          -- deposit | purchase | refund
    amount_cents  INTEGER NOT NULL,       -- + adds to balance, - takes from it
    balance_after INTEGER NOT NULL,
    order_id      INTEGER,
    note          TEXT,
    created       INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS ledger_seller ON seller_ledger(seller_id, id);
`);

// Columns added after the first version: add them to an existing database.
const cols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
if (!cols.includes('seller_id')) db.exec('ALTER TABLE orders ADD COLUMN seller_id INTEGER');
if (!cols.includes('seller_ref')) db.exec('ALTER TABLE orders ADD COLUMN seller_ref TEXT');
if (!cols.includes('pay_method')) db.exec('ALTER TABLE orders ADD COLUMN pay_method TEXT'); // payway | aba_khqr (old: balance)
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS orders_seller_ref ON orders(seller_id, seller_ref)');
const sellerCols = db.prepare('PRAGMA table_info(sellers)').all().map((c) => c.name);
// Encrypted copy of the seller key for "Copy key" in /admin (see keyvault.js). Empty for keys made before.
if (!sellerCols.includes('key_enc')) db.exec('ALTER TABLE sellers ADD COLUMN key_enc TEXT');

/** Run fn inside one transaction (all or nothing). */
export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

// A crash in the middle of a delivery leaves an order "delivering": put it back in the queue.
// Safe because the ROS LD ref makes the retry idempotent.
db.prepare(`UPDATE orders SET status = 'paid' WHERE status = 'delivering'`).run();

export const now = () => Math.floor(Date.now() / 1000);
