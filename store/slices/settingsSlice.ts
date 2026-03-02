import { createSlice, PayloadAction } from '@reduxjs/toolkit';

import { getLocale } from '@/i18n';

type Locale = 'tr' | 'en';
type ThemeMode = 'light' | 'dark';

type SettingsState = {
  locale: Locale;
  theme: ThemeMode;
};

const initialState: SettingsState = {
  locale: getLocale(),
  theme: 'light',
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setLocale(state, action: PayloadAction<Locale>) {
      state.locale = action.payload;
    },
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
    },
  },
});

export const { setLocale, setTheme } = settingsSlice.actions;
export default settingsSlice.reducer;
