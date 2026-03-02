import * as SQLite from 'expo-sqlite';

export async function up(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER PRIMARY KEY,
      applied_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      icon TEXT,
      color TEXT,
      kind TEXT NOT NULL CHECK(kind IN ('income','expense','system')),
      is_favorite INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK(type IN ('income','expense')),
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'TRY',
      category_id TEXT NOT NULL,
      note TEXT,
      date INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      target_amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'TRY',
      current_amount REAL NOT NULL DEFAULT 0,
      target_date INTEGER,
      status TEXT NOT NULL CHECK(status IN ('active','completed','archived')),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS recurring_rules (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'TRY',
      category_id TEXT NOT NULL,
      due_day INTEGER NOT NULL,
      remind_days_before INTEGER NOT NULL DEFAULT 3,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS recurring_instances (
      id TEXT PRIMARY KEY,
      rule_id TEXT NOT NULL,
      due_date INTEGER NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('pending','paid','overdue')),
      paid_at INTEGER,
      notification_id TEXT,
      created_at INTEGER NOT NULL,
      UNIQUE (rule_id, due_date),
      FOREIGN KEY (rule_id) REFERENCES recurring_rules(id)
    );

    CREATE TABLE IF NOT EXISTS installment_plans (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      total_amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'TRY',
      category_id TEXT NOT NULL,
      start_date INTEGER NOT NULL,
      installment_count INTEGER NOT NULL,
      monthly_amount REAL NOT NULL,
      remind_days_before INTEGER NOT NULL DEFAULT 3,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS installment_instances (
      id TEXT PRIMARY KEY,
      plan_id TEXT NOT NULL,
      due_date INTEGER NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('pending','paid','overdue')),
      paid_at INTEGER,
      notification_id TEXT,
      created_at INTEGER NOT NULL,
      UNIQUE (plan_id, due_date),
      FOREIGN KEY (plan_id) REFERENCES installment_plans(id)
    );

    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      symbol TEXT NOT NULL,
      name TEXT NOT NULL,
      unit TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'TRY',
      created_at INTEGER NOT NULL,
      UNIQUE (symbol)
    );

    CREATE TABLE IF NOT EXISTS asset_transactions (
      id TEXT PRIMARY KEY,
      asset_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('buy','sell')),
      quantity REAL NOT NULL,
      price_per_unit REAL NOT NULL,
      total_value REAL NOT NULL,
      fee REAL NOT NULL DEFAULT 0,
      date INTEGER NOT NULL,
      note TEXT,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (asset_id) REFERENCES assets(id)
    );
  `);
}
