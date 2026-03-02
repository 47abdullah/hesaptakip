import { getAll, getFirst, run } from '@/database/client';
import { Transaction, TransactionInsert, TransactionUpdate, TransactionType } from '@/types/models';
import { uuid } from '@/utils/id';

export type MonthlyTotals = {
  income: number;
  expense: number;
  net: number;
};

export type CategoryTotals = {
  category_id: string;
  type: TransactionType;
  total: number;
};

export async function create(input: TransactionInsert): Promise<string> {
  const now = Date.now();
  const id = input.id ?? uuid();
  const createdAt = input.created_at ?? now;
  const updatedAt = input.updated_at ?? now;

  await run(
    `INSERT INTO transactions
      (id, type, amount, currency, category_id, note, date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.type,
      input.amount,
      input.currency ?? 'TRY',
      input.category_id,
      input.note ?? null,
      input.date,
      createdAt,
      updatedAt,
    ]
  );

  return id;
}

export async function update(id: string, updates: TransactionUpdate): Promise<void> {
  const fields: string[] = [];
  const values: Array<string | number | null> = [];

  if (updates.type !== undefined) {
    fields.push('type = ?');
    values.push(updates.type);
  }
  if (updates.amount !== undefined) {
    fields.push('amount = ?');
    values.push(updates.amount);
  }
  if (updates.currency !== undefined) {
    fields.push('currency = ?');
    values.push(updates.currency);
  }
  if (updates.category_id !== undefined) {
    fields.push('category_id = ?');
    values.push(updates.category_id);
  }
  if (updates.note !== undefined) {
    fields.push('note = ?');
    values.push(updates.note ?? null);
  }
  if (updates.date !== undefined) {
    fields.push('date = ?');
    values.push(updates.date);
  }

  if (fields.length === 0) {
    return;
  }

  fields.push('updated_at = ?');
  values.push(Date.now());
  values.push(id);

  await run(`UPDATE transactions SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function remove(id: string): Promise<void> {
  await run('DELETE FROM transactions WHERE id = ?', [id]);
}

export async function getById(id: string): Promise<Transaction | null> {
  return getFirst<Transaction>('SELECT * FROM transactions WHERE id = ?', [id]);
}

export async function listByMonth(monthStart: number, monthEnd: number): Promise<Transaction[]> {
  return getAll<Transaction>(
    'SELECT * FROM transactions WHERE date BETWEEN ? AND ? ORDER BY date DESC',
    [monthStart, monthEnd]
  );
}

export async function totalsByMonth(monthStart: number, monthEnd: number): Promise<MonthlyTotals> {
  const row = await getFirst<{ income: number | null; expense: number | null }>(
    `SELECT
      SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
      SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
     FROM transactions
     WHERE date BETWEEN ? AND ?`,
    [monthStart, monthEnd]
  );

  const income = row?.income ?? 0;
  const expense = row?.expense ?? 0;
  return { income, expense, net: income - expense };
}

export async function totalsByCategory(monthStart: number, monthEnd: number): Promise<CategoryTotals[]> {
  return getAll<CategoryTotals>(
    `SELECT category_id, type, SUM(amount) as total
     FROM transactions
     WHERE date BETWEEN ? AND ?
     GROUP BY category_id, type`,
    [monthStart, monthEnd]
  );
}
