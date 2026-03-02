import * as SQLite from 'expo-sqlite';

export async function up(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_transactions_cat_date ON transactions(category_id, date);
    CREATE INDEX IF NOT EXISTS idx_transactions_type_date ON transactions(type, date);

    CREATE INDEX IF NOT EXISTS idx_recurring_due_status ON recurring_instances(due_date, status);
    CREATE INDEX IF NOT EXISTS idx_installment_due_status ON installment_instances(due_date, status);

    CREATE INDEX IF NOT EXISTS idx_asset_tx_asset_date ON asset_transactions(asset_id, date);
    CREATE INDEX IF NOT EXISTS idx_asset_tx_date ON asset_transactions(date);
  `);
}
