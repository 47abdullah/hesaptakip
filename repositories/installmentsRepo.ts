import { getAll, getFirst, run } from '@/database/client';
import {
  InstallmentInstance,
  InstallmentPlan,
  InstallmentPlanInsert,
  InstallmentPlanUpdate,
} from '@/types/models';
import { addMonths } from '@/utils/dates';
import { uuid } from '@/utils/id';

export async function createPlan(input: InstallmentPlanInsert): Promise<string> {
  const id = input.id ?? uuid();
  const createdAt = input.created_at ?? Date.now();

  await run(
    `INSERT INTO installment_plans
      (id, title, total_amount, currency, category_id, start_date, installment_count,
       monthly_amount, remind_days_before, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.title,
      input.total_amount,
      input.currency ?? 'TRY',
      input.category_id,
      input.start_date,
      input.installment_count,
      input.monthly_amount,
      input.remind_days_before ?? 3,
      input.is_active ?? 1,
      createdAt,
    ]
  );

  return id;
}

export async function updatePlan(id: string, updates: InstallmentPlanUpdate): Promise<void> {
  const fields: string[] = [];
  const values: Array<string | number | null> = [];

  if (updates.title !== undefined) {
    fields.push('title = ?');
    values.push(updates.title);
  }
  if (updates.total_amount !== undefined) {
    fields.push('total_amount = ?');
    values.push(updates.total_amount);
  }
  if (updates.currency !== undefined) {
    fields.push('currency = ?');
    values.push(updates.currency);
  }
  if (updates.category_id !== undefined) {
    fields.push('category_id = ?');
    values.push(updates.category_id);
  }
  if (updates.start_date !== undefined) {
    fields.push('start_date = ?');
    values.push(updates.start_date);
  }
  if (updates.installment_count !== undefined) {
    fields.push('installment_count = ?');
    values.push(updates.installment_count);
  }
  if (updates.monthly_amount !== undefined) {
    fields.push('monthly_amount = ?');
    values.push(updates.monthly_amount);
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
  await run(`UPDATE installment_plans SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function removePlan(id: string): Promise<void> {
  await run('DELETE FROM installment_plans WHERE id = ?', [id]);
}

export async function getPlanById(id: string): Promise<InstallmentPlan | null> {
  return getFirst<InstallmentPlan>('SELECT * FROM installment_plans WHERE id = ?', [id]);
}

export async function listPlans(): Promise<InstallmentPlan[]> {
  return getAll<InstallmentPlan>('SELECT * FROM installment_plans ORDER BY created_at DESC');
}

export async function generateInstancesForPlan(planId: string): Promise<void> {
  const plan = await getPlanById(planId);
  if (!plan || plan.is_active === 0) {
    return;
  }

  await run('BEGIN');
  try {
    for (let i = 0; i < plan.installment_count; i += 1) {
      const dueDate = addMonths(plan.start_date, i);
      await run(
        `INSERT OR IGNORE INTO installment_instances
          (id, plan_id, due_date, amount, status, paid_at, notification_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          uuid(),
          planId,
          dueDate,
          plan.monthly_amount,
          'pending',
          null,
          null,
          Date.now(),
        ]
      );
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
): Promise<InstallmentInstance[]> {
  return getAll<InstallmentInstance>(
    'SELECT * FROM installment_instances WHERE due_date BETWEEN ? AND ? ORDER BY due_date ASC',
    [fromDate, toDate]
  );
}

export async function listInstancesByPlan(planId: string): Promise<InstallmentInstance[]> {
  return getAll<InstallmentInstance>(
    'SELECT * FROM installment_instances WHERE plan_id = ? ORDER BY due_date ASC',
    [planId]
  );
}

export async function markInstancePaid(instanceId: string, paidAt: number): Promise<void> {
  await run('UPDATE installment_instances SET status = ?, paid_at = ? WHERE id = ?', [
    'paid',
    paidAt,
    instanceId,
  ]);
}
