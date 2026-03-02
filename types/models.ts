export interface SchemaVersion {
  version: number;
  applied_at: number;
}

export type CategoryKind = 'income' | 'expense' | 'system';

export interface Category {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  kind: CategoryKind;
  is_favorite: 0 | 1;
  sort_order: number;
  created_at: number;
}

export type CategoryInsert = Omit<Category, 'id' | 'created_at'> & {
  id?: string;
  created_at?: number;
};

export type CategoryUpdate = Partial<Omit<Category, 'id' | 'created_at'>>;

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  category_id: string;
  note: string | null;
  date: number;
  created_at: number;
  updated_at: number;
}

export type TransactionInsert = Omit<Transaction, 'id' | 'created_at' | 'updated_at'> & {
  id?: string;
  created_at?: number;
  updated_at?: number;
};

export type TransactionUpdate = Partial<Omit<Transaction, 'id' | 'created_at' | 'updated_at'>>;

export type GoalStatus = 'active' | 'completed' | 'archived';

export interface Goal {
  id: string;
  title: string;
  target_amount: number;
  currency: string;
  current_amount: number;
  target_date: number | null;
  status: GoalStatus;
  created_at: number;
  updated_at: number;
}

export interface GoalContribution {
  goal_id: string;
  amount: number;
}

export type GoalInsert = Omit<Goal, 'id' | 'created_at' | 'updated_at'> & {
  id?: string;
  created_at?: number;
  updated_at?: number;
};

export type GoalUpdate = Partial<Omit<Goal, 'id' | 'created_at' | 'updated_at'>>;

export type RecurringStatus = 'pending' | 'paid' | 'overdue';

export interface RecurringRule {
  id: string;
  title: string;
  amount: number;
  currency: string;
  category_id: string;
  due_day: number;
  remind_days_before: number;
  is_active: 0 | 1;
  created_at: number;
}

export type RecurringRuleInsert = Omit<RecurringRule, 'id' | 'created_at'> & {
  id?: string;
  created_at?: number;
};

export type RecurringRuleUpdate = Partial<Omit<RecurringRule, 'id' | 'created_at'>>;

export interface RecurringInstance {
  id: string;
  rule_id: string;
  due_date: number;
  status: RecurringStatus;
  paid_at: number | null;
  notification_id: string | null;
  created_at: number;
}

export type RecurringInstanceInsert = Omit<RecurringInstance, 'id' | 'created_at'> & {
  id?: string;
  created_at?: number;
};

export type RecurringInstanceUpdate = Partial<Omit<RecurringInstance, 'id' | 'created_at'>>;

export interface InstallmentPlan {
  id: string;
  title: string;
  total_amount: number;
  currency: string;
  category_id: string;
  start_date: number;
  installment_count: number;
  monthly_amount: number;
  remind_days_before: number;
  is_active: 0 | 1;
  created_at: number;
}

export type InstallmentPlanInsert = Omit<InstallmentPlan, 'id' | 'created_at'> & {
  id?: string;
  created_at?: number;
};

export type InstallmentPlanUpdate = Partial<Omit<InstallmentPlan, 'id' | 'created_at'>>;

export interface InstallmentInstance {
  id: string;
  plan_id: string;
  due_date: number;
  amount: number;
  status: RecurringStatus;
  paid_at: number | null;
  notification_id: string | null;
  created_at: number;
}

export type InstallmentInstanceInsert = Omit<InstallmentInstance, 'id' | 'created_at'> & {
  id?: string;
  created_at?: number;
};

export type InstallmentInstanceUpdate = Partial<Omit<InstallmentInstance, 'id' | 'created_at'>>;

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  unit: string;
  currency: string;
  created_at: number;
}

export type AssetInsert = Omit<Asset, 'id' | 'created_at'> & {
  id?: string;
  created_at?: number;
};

export type AssetUpdate = Partial<Omit<Asset, 'id' | 'created_at'>>;

export type AssetTransactionType = 'buy' | 'sell';

export interface AssetTransaction {
  id: string;
  asset_id: string;
  type: AssetTransactionType;
  quantity: number;
  price_per_unit: number;
  total_value: number;
  fee: number;
  date: number;
  note: string | null;
  created_at: number;
}

export type AssetTransactionInsert = Omit<AssetTransaction, 'id' | 'created_at'> & {
  id?: string;
  created_at?: number;
};

export type AssetTransactionUpdate = Partial<Omit<AssetTransaction, 'id' | 'created_at'>>;
