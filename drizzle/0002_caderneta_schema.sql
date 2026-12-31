DROP TABLE IF EXISTS entry_details;
--> statement-breakpoint
DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE children (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  birth_date TEXT NOT NULL,
  sex TEXT NOT NULL DEFAULT '',
  blood_type TEXT NOT NULL DEFAULT '',
  pediatrician TEXT NOT NULL DEFAULT '',
  health_post TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE vaccine_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  child_id INTEGER NOT NULL,
  vaccine_key TEXT NOT NULL,
  applied_date TEXT NOT NULL,
  place TEXT NOT NULL DEFAULT '',
  lot TEXT NOT NULL DEFAULT '',
  professional TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
CREATE TABLE growth_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  child_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  weight_kg REAL,
  height_cm REAL,
  head_cm REAL,
  notes TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
CREATE TABLE appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  child_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL DEFAULT '',
  place TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'consulta',
  status TEXT NOT NULL DEFAULT 'agendada'
);
--> statement-breakpoint
CREATE TABLE documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  child_id INTEGER NOT NULL,
  doc_key TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE settings (
  id INTEGER PRIMARY KEY,
  family TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  theme TEXT NOT NULL DEFAULT 'verde',
  base_url TEXT NOT NULL DEFAULT '',
  active_child_id INTEGER
);
