import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import * as goalsRepo from '@/repositories/goalsRepo';
import { Goal, GoalContribution, GoalInsert, GoalUpdate } from '@/types/models';

type GoalsState = {
  items: Goal[];
  loading: boolean;
  error: string | null;
  contributions: GoalContribution[];
  contributionsLoading: boolean;
};

const initialState: GoalsState = {
  items: [],
  loading: false,
  error: null,
  contributions: [],
  contributionsLoading: false,
};

export const fetchActiveGoals = createAsyncThunk('goals/fetchActive', async () => {
  return goalsRepo.listActive();
});

export const createGoal = createAsyncThunk('goals/create', async (input: GoalInsert) => {
  await goalsRepo.create(input);
  return goalsRepo.listActive();
});

export const updateGoal = createAsyncThunk(
  'goals/update',
  async ({ id, updates }: { id: string; updates: GoalUpdate }) => {
    await goalsRepo.update(id, updates);
    return goalsRepo.listActive();
  }
);

export const deleteGoal = createAsyncThunk('goals/delete', async (id: string) => {
  await goalsRepo.remove(id);
  return goalsRepo.listActive();
});

export const completeGoal = createAsyncThunk('goals/complete', async (id: string) => {
  await goalsRepo.update(id, { status: 'completed' });
  return goalsRepo.listActive();
});

export const adjustGoalAmount = createAsyncThunk(
  'goals/adjustAmount',
  async ({ id, delta }: { id: string; delta: number }) => {
    await goalsRepo.addToGoal(id, delta);
    return goalsRepo.listActive();
  }
);

export const fetchGoalContributions = createAsyncThunk(
  'goals/fetchContributions',
  async ({ fromDate, toDate }: { fromDate: number; toDate: number }) => {
    return goalsRepo.listGoalContributionsByRange(fromDate, toDate);
  }
);

const goalsSlice = createSlice({
  name: 'goals',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchActiveGoals.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchActiveGoals.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchActiveGoals.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      });
    builder
      .addCase(createGoal.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createGoal.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(createGoal.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(updateGoal.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateGoal.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(updateGoal.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(deleteGoal.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteGoal.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(deleteGoal.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(completeGoal.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(completeGoal.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(completeGoal.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(adjustGoalAmount.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(adjustGoalAmount.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(adjustGoalAmount.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      });
    builder
      .addCase(fetchGoalContributions.pending, (state) => {
        state.contributionsLoading = true;
      })
      .addCase(fetchGoalContributions.fulfilled, (state, action) => {
        state.contributionsLoading = false;
        state.contributions = action.payload;
      })
      .addCase(fetchGoalContributions.rejected, (state, action) => {
        state.contributionsLoading = false;
        state.error = action.error.message ?? 'failed';
      });
  },
});

export default goalsSlice.reducer;
