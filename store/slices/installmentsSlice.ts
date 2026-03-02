import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import * as installmentsRepo from '@/repositories/installmentsRepo';
import {
  InstallmentInstance,
  InstallmentPlan,
  InstallmentPlanInsert,
  InstallmentPlanUpdate,
} from '@/types/models';

type InstallmentsState = {
  plans: InstallmentPlan[];
  currentPlan: InstallmentPlan | null;
  planInstances: InstallmentInstance[];
  upcoming: InstallmentInstance[];
  loading: boolean;
  error: string | null;
};

const initialState: InstallmentsState = {
  plans: [],
  currentPlan: null,
  planInstances: [],
  upcoming: [],
  loading: false,
  error: null,
};

export const fetchInstallmentPlans = createAsyncThunk('installments/fetchPlans', async () => {
  return installmentsRepo.listPlans();
});

export const fetchInstallmentPlanById = createAsyncThunk(
  'installments/fetchPlanById',
  async (id: string) => {
    return installmentsRepo.getPlanById(id);
  }
);

export const fetchInstallmentInstancesByPlan = createAsyncThunk(
  'installments/fetchPlanInstances',
  async (planId: string) => {
    return installmentsRepo.listInstancesByPlan(planId);
  }
);

export const createInstallmentPlan = createAsyncThunk(
  'installments/createPlan',
  async (input: InstallmentPlanInsert) => {
    const planId = await installmentsRepo.createPlan(input);
    await installmentsRepo.generateInstancesForPlan(planId);
    return installmentsRepo.listPlans();
  }
);

export const updateInstallmentPlan = createAsyncThunk(
  'installments/updatePlan',
  async ({ id, updates }: { id: string; updates: InstallmentPlanUpdate }) => {
    await installmentsRepo.updatePlan(id, updates);
    return installmentsRepo.listPlans();
  }
);

export const deleteInstallmentPlan = createAsyncThunk(
  'installments/deletePlan',
  async (id: string) => {
    await installmentsRepo.removePlan(id);
    return installmentsRepo.listPlans();
  }
);

export const toggleInstallmentPlan = createAsyncThunk(
  'installments/togglePlan',
  async ({ id, isActive }: { id: string; isActive: 0 | 1 }) => {
    await installmentsRepo.updatePlan(id, { is_active: isActive });
    return installmentsRepo.listPlans();
  }
);

export const generateInstallmentInstances = createAsyncThunk(
  'installments/generateInstances',
  async (planId: string) => {
    await installmentsRepo.generateInstancesForPlan(planId);
    return true;
  }
);

export const fetchUpcomingInstallments = createAsyncThunk(
  'installments/fetchUpcoming',
  async ({ fromDate, toDate }: { fromDate: number; toDate: number }) => {
    return installmentsRepo.listUpcomingInstances(fromDate, toDate);
  }
);

export const markInstallmentPaid = createAsyncThunk(
  'installments/markPaid',
  async ({ instanceId, planId }: { instanceId: string; planId: string }) => {
    await installmentsRepo.markInstancePaid(instanceId, Date.now());
    return installmentsRepo.listInstancesByPlan(planId);
  }
);

const installmentsSlice = createSlice({
  name: 'installments',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchInstallmentPlans.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInstallmentPlans.fulfilled, (state, action) => {
        state.loading = false;
        state.plans = action.payload;
      })
      .addCase(fetchInstallmentPlans.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(fetchInstallmentPlanById.fulfilled, (state, action) => {
        state.currentPlan = action.payload ?? null;
      })
      .addCase(fetchInstallmentInstancesByPlan.fulfilled, (state, action) => {
        state.planInstances = action.payload;
      })
      .addCase(createInstallmentPlan.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createInstallmentPlan.fulfilled, (state, action) => {
        state.loading = false;
        state.plans = action.payload;
      })
      .addCase(createInstallmentPlan.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(updateInstallmentPlan.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateInstallmentPlan.fulfilled, (state, action) => {
        state.loading = false;
        state.plans = action.payload;
      })
      .addCase(updateInstallmentPlan.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(deleteInstallmentPlan.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteInstallmentPlan.fulfilled, (state, action) => {
        state.loading = false;
        state.plans = action.payload;
      })
      .addCase(deleteInstallmentPlan.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(toggleInstallmentPlan.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(toggleInstallmentPlan.fulfilled, (state, action) => {
        state.loading = false;
        state.plans = action.payload;
      })
      .addCase(toggleInstallmentPlan.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(fetchUpcomingInstallments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUpcomingInstallments.fulfilled, (state, action) => {
        state.loading = false;
        state.upcoming = action.payload;
      })
      .addCase(fetchUpcomingInstallments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      });
    builder
      .addCase(markInstallmentPaid.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(markInstallmentPaid.fulfilled, (state, action) => {
        state.loading = false;
        state.planInstances = action.payload;
      })
      .addCase(markInstallmentPaid.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      });
  },
});

export default installmentsSlice.reducer;
