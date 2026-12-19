export const SCHEMA_VERSION = 2;

export const SCHEMA_V1 = `
  CREATE TABLE categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 48),
    name_key TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL,
    icon TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0 CHECK(is_default IN (0, 1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  ) STRICT;

  CREATE TABLE transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK(type IN ('budget_addition', 'expense')),
    amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 99999999999),
    title TEXT,
    category_id INTEGER REFERENCES categories(id) ON DELETE RESTRICT,
    note TEXT CHECK(length(note) <= 200),
    transaction_date TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CHECK(
      (type = 'budget_addition' AND category_id IS NULL AND title IS NOT NULL
        AND length(trim(title)) BETWEEN 1 AND 72 AND note IS NULL)
      OR (type = 'expense' AND category_id IS NOT NULL AND title IS NULL)
    )
  ) STRICT;

  CREATE INDEX transactions_date ON transactions(transaction_date DESC, id DESC);
  CREATE INDEX transactions_type_date ON transactions(type, transaction_date);
  CREATE INDEX transactions_category ON transactions(category_id, transaction_date);
`;

export const SCHEMA_V2 = `
  CREATE TABLE preferences (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  ) STRICT;
`;
