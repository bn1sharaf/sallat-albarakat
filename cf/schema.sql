-- Run once on the D1 database (Cloudflare dashboard > D1 > bb-news > Console), or:
--   npx wrangler d1 execute bb-news --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  username TEXT NOT NULL,
  hash TEXT NOT NULL,
  created TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  csrf TEXT NOT NULL,
  username TEXT NOT NULL,
  created INTEGER NOT NULL,
  last INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS rate (
  k TEXT PRIMARY KEY,
  c INTEGER NOT NULL,
  t INTEGER NOT NULL,
  l INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS news (
  id TEXT PRIMARY KEY,
  b INTEGER NOT NULL,
  d TEXT NOT NULL,
  st TEXT NOT NULL,
  t_ar TEXT NOT NULL DEFAULT '', t_en TEXT NOT NULL DEFAULT '',
  x_ar TEXT NOT NULL DEFAULT '', x_en TEXT NOT NULL DEFAULT '',
  bd_ar TEXT NOT NULL DEFAULT '', bd_en TEXT NOT NULL DEFAULT '',
  img TEXT NOT NULL DEFAULT '',
  u TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS news_d ON news (d DESC);
CREATE TABLE IF NOT EXISTS images (
  id TEXT PRIMARY KEY,
  mime TEXT NOT NULL,
  b64 TEXT NOT NULL,
  size INTEGER NOT NULL,
  created INTEGER NOT NULL
);
-- Partnership / quote requests from the website form (the Worker also creates this table by itself on first use).
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  created INTEGER NOT NULL,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  extra TEXT NOT NULL DEFAULT '{}',
  lang TEXT NOT NULL DEFAULT 'ar',
  st TEXT NOT NULL DEFAULT 'new'
);
CREATE INDEX IF NOT EXISTS leads_c ON leads (created DESC);
