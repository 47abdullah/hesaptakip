import { configureStore } from '@reduxjs/toolkit';

import categoriesReducer from '@/store/slices/categoriesSlice';
import transactionsReducer from '@/store/slices/transactionsSlice';
import recurringReducer from '@/store/slices/recurringSlice';
import installmentsReducer from '@/store/slices/installmentsSlice';
import goalsReducer from '@/store/slices/goalsSlice';
import assetsReducer from '@/store/slices/assetsSlice';
import settingsReducer from '@/store/slices/settingsSlice';

export const store = configureStore({
  reducer: {
    categories: categoriesReducer,
    transactions: transactionsReducer,
    recurring: recurringReducer,
    installments: installmentsReducer,
    goals: goalsReducer,
    assets: assetsReducer,
    settings: settingsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
