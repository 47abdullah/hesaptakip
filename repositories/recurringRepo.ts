import { getAll, getFirst, run } from '@/database/client';
import {
  RecurringInstance,
  RecurringRule,
  RecurringRuleInsert,
  RecurringRuleUpdate,
} from '@/types/models';
import { addMonths, endOfMonthTs, startOfMonthTs } from '@/utils/dates';
import { uuid } from '@/utils/id';

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function buildDueDate(monthTs: number, dueDay: number): number {
  const d = new Date(monthTs);
  const year = d.getFullYear();
  const month = d.getMonth();
  const day = Math.min(dueDay, daysInMonth(year, month));
  return new Date(year, month, day, 0, 0, 0, 0).getTime();
}

export async function createRule(input: RecurringRuleInsert): Promise<string> {
  const id = input.id ?? uuid();
  const createdAt = input.created_at ?? Date.now();

  await run(
    `INSERT INTO recurring_rules
      (id, title, amount, currency, category_id, due_day, remind_days_before, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.title,
      input.amount,
      input.currency ?? 'TRY',
      input.category_id,
      input.due_day,
      input.remind_days_before ?? 3,
      input.is_active ?? 1,
      createdAt,
    ]
  );

  return id;
}

export async function updateRule(id: string, updates: RecurringRuleUpdate): Promise<void> {
  const fields: string[] = [];
  const values: Array<string | number | null> = [];

  if (updates.title !== undefined) {
    fields.push('title = ?');
    values.push(updates.title);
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
  if (updates.due_day !== undefined) {
    fields.push('due_day = ?');
    values.push(updates.due_day);
  }
  if (updates.remind_days_before !== undefined) {
    fields.push('remind_days_before = ?');
    values.push(updates.remind_days_before);
  }
  if (updates.is_active !== undefined) {
    fields.push('is_active = ?');
    values.push(updates.is_active);
  }

  if (fields.length === 0) {
    return;
  }

  values.push(id);
  await run(`UPDATE recurring_rules SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function removeRule(id: string): Promise<void> {
  await run('DELETE FROM recurring_rules WHERE id = ?', [id]);
}

export async function getRuleById(id: string): Promise<RecurringRule | null> {
  return getFirst<RecurringRule>('SELECT * FROM recurring_rules WHERE id = ?', [id]);
}

export async function listRules(): Promise<RecurringRule[]> {
  return getAll<RecurringRule>('SELECT * FROM recurring_rules ORDER BY created_at DESC');
}

export async function ensureInstances(
  ruleId: string,
  fromDate: number,
  toDate: number
): Promise<void> {
  const rule = await getRuleById(ruleId);
  if (!rule || rule.is_active === 0) {
    return;
  }

  const start = startOfMonthTs(fromDate);
  const end = endOfMonthTs(toDate);
  let cursor = start;

  await run('BEGIN');
  try {
    while (cursor <= end) {
      const dueDate = buildDueDate(cursor, rule.due_day);
      if (dueDate >= fromDate && dueDate <= toDate) {
        await run(
          `INSERT OR IGNORE INTO recurring_instances
            (id, rule_id, due_date, status, paid_at, notification_id, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            uuid(),
            ruleId,
            dueDate,
            'pending',
            null,
            null,
            Date.now(),
          ]
        );
      }
      cursor = addMonths(cursor, 1);
    }
    await run('COMMIT');
  } catch (error) {
    await run('ROLLBACK');
    throw error;
  }
}

export async function listUpcomingInstances(
  fromDate: number,
  toDate: number
): Promise<RecurringInstance[]> {
  return getAll<RecurringInstance>(
    'SELECT * FROM recurring_instances WHERE due_date BETWEEN ? AND ? ORDER BY due_date ASC',
    [fromDate, toDate]
  );
}

export async function markInstancePaid(instanceId: string, paidAt: number): Promise<void> {
  await run('UPDATE recurring_instances SET status = ?, paid_at = ? WHERE id = ?', [
    'paid',
    paidAt,
    instanceId,
  ]);
}
