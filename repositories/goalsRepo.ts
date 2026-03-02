import { getAll, getFirst, run, withTransaction } from '@/database/client';
import { Goal, GoalContribution, GoalInsert, GoalUpdate } from '@/types/models';
import { uuid } from '@/utils/id';

export async function create(input: GoalInsert): Promise<string> {
  const now = Date.now();
  const id = input.id ?? uuid();
  const createdAt = input.created_at ?? now;
  const updatedAt = input.updated_at ?? now;

  await run(
    `INSERT INTO goals
      (id, title, target_amount, currency, current_amount, target_date, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.title,
      input.target_amount,
      input.currency ?? 'TRY',
      input.current_amount ?? 0,
      input.target_date ?? null,
      input.status,
      createdAt,
      updatedAt,
    ]
  );

  return id;
}

export async function update(id: string, updates: GoalUpdate): Promise<void> {
  const fields: string[] = [];
  const values: Array<string | number | null> = [];

  if (updates.title !== undefined) {
    fields.push('title = ?');
    values.push(updates.title);
  }
  if (updates.target_amount !== undefined) {
    fields.push('target_amount = ?');
    values.push(updates.target_amount);
  }
  if (updates.currency !== undefined) {
    fields.push('currency = ?');
    values.push(updates.currency);
  }
  if (updates.current_amount !== undefined) {
    fields.push('current_amount = ?');
    values.push(updates.current_amount);
  }
  if (updates.target_date !== undefined) {
    fields.push('target_date = ?');
    values.push(updates.target_date ?? null);
  }
  if (updates.status !== undefined) {
    fields.push('status = ?');
    values.push(updates.status);
  }

  if (fields.length === 0) {
    return;
  }

  fields.push('updated_at = ?');
  values.push(Date.now());
  values.push(id);

  await run(`UPDATE goals SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function remove(id: string): Promise<void> {
  await run('DELETE FROM goals WHERE id = ?', [id]);
}

export async function getById(id: string): Promise<Goal | null> {
  return getFirst<Goal>('SELECT * FROM goals WHERE id = ?', [id]);
}

export async function listActive(): Promise<Goal[]> {
  return getAll<Goal>('SELECT * FROM goals WHERE status = ? ORDER BY created_at DESC', ['active']);
}

export async function addToGoal(goalId: string, amount: number): Promise<void> {
  if (amount === 0) {
    return;
  }
  const now = Date.now();
  await withTransaction(async (database) => {
    await database.runAsync(
      'UPDATE goals SET current_amount = current_amount + ?, updated_at = ? WHERE id = ?',
      [amount, now, goalId]
    );
    await database.runAsync(
      'INSERT INTO goal_transactions (id, goal_id, amount, date, created_at) VALUES (?, ?, ?, ?, ?)',
      [uuid(), goalId, amount, now, now]
    );
  });
}

export async function listGoalContributionsByRange(
  fromDate: number,
  toDate: number
): Promise<GoalContribution[]> {
  return getAll<GoalContribution>(
    `SELECT goal_id, SUM(amount) as amount
     FROM goal_transactions
     WHERE date >= ? AND date <= ?
     GROUP BY goal_id`,
    [fromDate, toDate]
  );
}
