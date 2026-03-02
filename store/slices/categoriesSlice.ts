import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import * as categoriesRepo from '@/repositories/categoriesRepo';
import { Category, CategoryInsert, CategoryUpdate } from '@/types/models';

type CategoriesState = {
  items: Category[];
  current: Category | null;
  loading: boolean;
  error: string | null;
};

const initialState: CategoriesState = {
  items: [],
  current: null,
  loading: false,
  error: null,
};

export const fetchCategories = createAsyncThunk('categories/fetchAll', async () => {
  return categoriesRepo.listAll();
});

export const fetchCategoryById = createAsyncThunk('categories/fetchById', async (id: string) => {
  return categoriesRepo.getById(id);
});

export const createCategory = createAsyncThunk('categories/create', async (input: CategoryInsert) => {
  await categoriesRepo.create(input);
  return categoriesRepo.listAll();
});

export const updateCategory = createAsyncThunk(
  'categories/update',
  async ({ id, updates }: { id: string; updates: CategoryUpdate }) => {
    await categoriesRepo.update(id, updates);
    return categoriesRepo.listAll();
  }
);

export const deleteCategory = createAsyncThunk('categories/delete', async (id: string) => {
  await categoriesRepo.remove(id);
  return categoriesRepo.listAll();
});

const categoriesSlice = createSlice({
  name: 'categories',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(fetchCategoryById.fulfilled, (state, action) => {
        state.current = action.payload ?? null;
      })
      .addCase(createCategory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createCategory.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(createCategory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(updateCategory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateCategory.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(updateCategory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      })
      .addCase(deleteCategory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteCategory.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(deleteCategory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'failed';
      });
  },
});

export default categoriesSlice.reducer;
