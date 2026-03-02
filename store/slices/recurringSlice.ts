import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import * as recurringRepo from '@/repositories/recurringRepo';
import {
  RecurringInstance,
  RecurringRule,
  RecurringRuleInsert,
  RecurringRuleUpdate,
} from '@/types/models';

type RecurringState = {
  rules: RecurringRule[];
  upcoming: RecurringInstance[];
  loading: boolean;
  error: string | null;
};

const initialState: RecurringState = {
  rules: [],
  upcoming: [],
  loading: false,
  error: null,
};

export const fetchRecurringRules = createAsyncThunk('recurring/fetchRules', async () => {
  return recurringRepo.listRules();
});

export const createRecurringRule = createAsyncThunk(
  'recurring/createRule',
  async (input: RecurringRuleInsert) => {
    await recurringRepo.createRule(input);
    return recurringRepo.listRules();
  }
);

export const updateRecurringRule = createAsyncThunk(
  'recurring/updateRule',
  async ({ id, updates }: { id: string; updates: RecurringRuleUpdate }) => {
    await recurringRepo.updateRule(id, updates);
    return recurringRepo.listRules();
  }
);

export const deleteRecurringRule = createAsyncThunk('recurring/deleteRule', async (id: string) => {
  await recurringRepo.removeRule(id);
  return recurringRepo.listRules();
});

export const toggleRecurringRule = createAsyncThunk(
  'recurring/toggleRule',
  async ({ id, isActive }: { id: string; isActive: 0 | 1 }) => {
    await recurringRepo.updateRule(id, { is_active: isActive });
    return recurringRepo.listRules();
  }
);

export const ensureRecurringInstances = createAsyncThunk(
  'recurring/ensureInstances',
  async ({ ruleId, fromDate, toDate }: { ruleId: string; fromDate: number; toDate: number }) => {
    await recurringRepo.ensureInstances(ruleId, fromDate, toDate);
    return true;
  }
);

export const fetchUpcomingRecurringInstances = createAsyncThunk(
  'recurring/fetchUpcoming',
  async ({ fromDate, toDate }: { fromDate: number; toDate: number }) => {
    return recurringRepo.listUpcomingInstances(fromDate, toDate);
  }
);

const recurringSlice = createSlice({
  name: 'recurring',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRecurringRules.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRecurringRules.fulfilled, (state, action) => {
        state.loading = false;
        state.rules = action.payload;
      })
      .addCase(fetchRecurringRules.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(createRecurringRule.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createRecurringRule.fulfilled, (state, action) => {
        state.loading = false;
        state.rules = action.payload;
      })
      .addCase(createRecurringRule.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(updateRecurringRule.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateRecurringRule.fulfilled, (state, action) => {
        state.loading = false;
        state.rules = action.payload;
      })
      .addCase(updateRecurringRule.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(deleteRecurringRule.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteRecurringRule.fulfilled, (state, action) => {
        state.loading = false;
        state.rules = action.payload;
      })
      .addCase(deleteRecurringRule.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(toggleRecurringRule.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(toggleRecurringRule.fulfilled, (state, action) => {
        state.loading = false;
        state.rules = action.payload;
      })
      .addCase(toggleRecurringRule.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(fetchUpcomingRecurringInstances.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUpcomingRecurringInstances.fulfilled, (state, action) => {
        state.loading = false;
        state.upcoming = action.payload;
      })
      .addCase(fetchUpcomingRecurringInstances.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      });
  },
});

export default recurringSlice.reducer;
