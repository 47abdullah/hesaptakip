import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import * as assetsRepo from '@/repositories/assetsRepo';
import * as assetTransactionsRepo from '@/repositories/assetTransactionsRepo';
import {
  Asset,
  AssetInsert,
  AssetTransaction,
  AssetTransactionInsert,
  AssetUpdate,
} from '@/types/models';

type AssetsState = {
  items: Asset[];
  current: Asset | null;
  transactions: AssetTransaction[];
  loading: boolean;
  error: string | null;
};

const initialState: AssetsState = {
  items: [],
  current: null,
  transactions: [],
  loading: false,
  error: null,
};

export const fetchAssets = createAsyncThunk('assets/fetchAll', async () => {
  return assetsRepo.listAllAssets();
});

export const fetchAssetById = createAsyncThunk('assets/fetchById', async (id: string) => {
  return assetsRepo.getById(id);
});

export const createAsset = createAsyncThunk('assets/create', async (input: AssetInsert) => {
  await assetsRepo.create(input);
  return assetsRepo.listAllAssets();
});

export const updateAsset = createAsyncThunk(
  'assets/update',
  async ({ id, updates }: { id: string; updates: AssetUpdate }) => {
    await assetsRepo.update(id, updates);
    return assetsRepo.listAllAssets();
  }
);

export const deleteAsset = createAsyncThunk('assets/delete', async (id: string) => {
  await assetsRepo.remove(id);
  return assetsRepo.listAllAssets();
});

export const fetchAssetTransactions = createAsyncThunk(
  'assets/fetchTransactions',
  async (assetId: string) => {
    return assetTransactionsRepo.listByAsset(assetId, 0, Date.now());
  }
);

export const createAssetWithTransaction = createAsyncThunk(
  'assets/createWithTransaction',
  async ({
    asset,
    transaction,
  }: {
    asset: AssetInsert;
    transaction: Omit<AssetTransactionInsert, 'asset_id'>;
  }) => {
    const assetId = await assetsRepo.create(asset);
    await assetTransactionsRepo.create({ ...transaction, asset_id: assetId });
    return assetsRepo.listAllAssets();
  }
);

const assetsSlice = createSlice({
  name: 'assets',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAssets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAssets.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchAssets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(fetchAssetById.fulfilled, (state, action) => {
        state.current = action.payload ?? null;
      })
      .addCase(fetchAssetTransactions.fulfilled, (state, action) => {
        state.transactions = action.payload;
      })
      .addCase(createAsset.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createAsset.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(createAsset.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(updateAsset.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateAsset.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(updateAsset.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(deleteAsset.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteAsset.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(deleteAsset.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      });
    builder
      .addCase(createAssetWithTransaction.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createAssetWithTransaction.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(createAssetWithTransaction.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      });
  },
});

export default assetsSlice.reducer;
