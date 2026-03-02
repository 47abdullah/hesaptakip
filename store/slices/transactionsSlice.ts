import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import * as transactionsRepo from '@/repositories/transactionsRepo';
import { CategoryTotals } from '@/repositories/transactionsRepo';
import {
  Transaction,
  TransactionInsert,
  TransactionUpdate,
} from '@/types/models';

type TransactionsState = {
  items: Transaction[];
  current: Transaction | null;
  loading: boolean;
  error: string | null;
  monthStart: number | null;
  monthEnd: number | null;
  totals: {
    income: number;
    expense: number;
    net: number;
  };
  categoryTotals: CategoryTotals[];
};

const initialState: TransactionsState = {
  items: [],
  current: null,
  loading: false,
  error: null,
  monthStart: null,
  monthEnd: null,
  totals: { income: 0, expense: 0, net: 0 },
  categoryTotals: [],
};

export const fetchTransactionsByMonth = createAsyncThunk(
  'transactions/fetchByMonth',
  async ({ monthStart, monthEnd }: { monthStart: number; monthEnd: number }) => {
    const items = await transactionsRepo.listByMonth(monthStart, monthEnd);
    return { items, monthStart, monthEnd };
  }
);

export const fetchMonthlyTotals = createAsyncThunk(
  'transactions/fetchTotals',
  async ({ monthStart, monthEnd }: { monthStart: number; monthEnd: number }) => {
    const totals = await transactionsRepo.totalsByMonth(monthStart, monthEnd);
    return { totals, monthStart, monthEnd };
  }
);

export const fetchCategoryTotals = createAsyncThunk(
  'transactions/fetchCategoryTotals',
  async ({ monthStart, monthEnd }: { monthStart: number; monthEnd: number }) => {
    return transactionsRepo.totalsByCategory(monthStart, monthEnd);
  }
);

export const fetchTransactionById = createAsyncThunk(
  'transactions/fetchById',
  async (id: string) => {
    return transactionsRepo.getById(id);
  }
);

export const createTransaction = createAsyncThunk(
  'transactions/create',
  async (input: TransactionInsert, { getState }) => {
    await transactionsRepo.create(input);
    const state = getState() as { transactions: TransactionsState };
    if (state.transactions.monthStart && state.transactions.monthEnd) {
      const [items, totals, categoryTotals] = await Promise.all([
        transactionsRepo.listByMonth(state.transactions.monthStart, state.transactions.monthEnd),
        transactionsRepo.totalsByMonth(state.transactions.monthStart, state.transactions.monthEnd),
        transactionsRepo.totalsByCategory(state.transactions.monthStart, state.transactions.monthEnd),
      ]);
      return { items, totals, categoryTotals };
    }
    return { items: [], totals: null, categoryTotals: [] };
  }
);

export const updateTransaction = createAsyncThunk(
  'transactions/update',
  async ({ id, updates }: { id: string; updates: TransactionUpdate }, { getState }) => {
    await transactionsRepo.update(id, updates);
    const state = getState() as { transactions: TransactionsState };
    if (state.transactions.monthStart && state.transactions.monthEnd) {
      const [items, totals, categoryTotals] = await Promise.all([
        transactionsRepo.listByMonth(state.transactions.monthStart, state.transactions.monthEnd),
        transactionsRepo.totalsByMonth(state.transactions.monthStart, state.transactions.monthEnd),
        transactionsRepo.totalsByCategory(state.transactions.monthStart, state.transactions.monthEnd),
      ]);
      return { items, totals, categoryTotals };
    }
    return { items: [], totals: null, categoryTotals: [] };
  }
);

export const deleteTransaction = createAsyncThunk(
  'transactions/delete',
  async (id: string, { getState }) => {
    await transactionsRepo.remove(id);
    const state = getState() as { transactions: TransactionsState };
    if (state.transactions.monthStart && state.transactions.monthEnd) {
      const [items, totals, categoryTotals] = await Promise.all([
        transactionsRepo.listByMonth(state.transactions.monthStart, state.transactions.monthEnd),
        transactionsRepo.totalsByMonth(state.transactions.monthStart, state.transactions.monthEnd),
        transactionsRepo.totalsByCategory(state.transactions.monthStart, state.transactions.monthEnd),
      ]);
      return { items, totals, categoryTotals };
    }
    return { items: [], totals: null, categoryTotals: [] };
  }
);

const transactionsSlice = createSlice({
  name: 'transactions',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTransactionsByMonth.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTransactionsByMonth.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.monthStart = action.payload.monthStart;
        state.monthEnd = action.payload.monthEnd;
      })
      .addCase(fetchTransactionsByMonth.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(fetchMonthlyTotals.fulfilled, (state, action) => {
        state.totals = action.payload.totals;
        state.monthStart = action.payload.monthStart;
        state.monthEnd = action.payload.monthEnd;
      })
      .addCase(fetchCategoryTotals.fulfilled, (state, action) => {
        state.categoryTotals = action.payload;
      })
      .addCase(fetchTransactionById.fulfilled, (state, action) => {
        state.current = action.payload ?? null;
      })
      .addCase(createTransaction.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createTransaction.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.items.length > 0) {
          state.items = action.payload.items;
        }
        if (action.payload.totals) {
          state.totals = action.payload.totals;
        }
        if (action.payload.categoryTotals) {
          state.categoryTotals = action.payload.categoryTotals;
        }
      })
      .addCase(createTransaction.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(updateTransaction.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateTransaction.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.items.length > 0) {
          state.items = action.payload.items;
        }
        if (action.payload.totals) {
          state.totals = action.payload.totals;
        }
        if (action.payload.categoryTotals) {
          state.categoryTotals = action.payload.categoryTotals;
        }
      })
      .addCase(updateTransaction.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(deleteTransaction.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteTransaction.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.items.length > 0) {
          state.items = action.payload.items;
        }
        if (action.payload.totals) {
          state.totals = action.payload.totals;
        }
        if (action.payload.categoryTotals) {
          state.categoryTotals = action.payload.categoryTotals;
        }
      })
      .addCase(deleteTransaction.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      });
  },
});

export default transactionsSlice.reducer;
