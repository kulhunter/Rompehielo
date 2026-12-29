-- Additive schema (safe to run on the existing tikk-orders D1 database).
CREATE TABLE IF NOT EXISTS rompehielo_orders (
  id TEXT PRIMARY KEY,
  deck_id TEXT NOT NULL UNIQUE,
  payload TEXT NOT NULL,
  flow_token TEXT UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('pending','paid','failed')),
  amount INTEGER NOT NULL CHECK (amount = 9990),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_checked TEXT
);
CREATE INDEX IF NOT EXISTS rompehielo_status ON rompehielo_orders(status, created_at);
