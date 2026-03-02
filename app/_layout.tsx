import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Alert } from 'react-native';
import 'react-native-reanimated';
import { Provider } from 'react-redux';

import { migrate } from '@/database/migrate';
import { seedDefaultAssets, seedDefaultCategories } from '@/database/seed';
import { setLocale, t } from '@/i18n';
import { store } from '@/store';
import { useAppSelector } from '@/store/hooks';

export const unstable_settings = {
  anchor: '(tabs)',
};

function AppShell() {
  const locale = useAppSelector((state) => state.settings.locale);

  useEffect(() => {
    setLocale(locale);
  }, [locale]);

  return (
    <ThemeProvider value={DefaultTheme}>
      <Stack key={locale}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', headerShown: false }} />
      </Stack>
      <StatusBar style="dark" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  useEffect(() => {
    const initDb = async () => {
      try {
        await migrate();
        await seedDefaultCategories();
        await seedDefaultAssets();
      } catch (error) {
        Alert.alert(t('common.error'), t('db.initFailed'));
      }
    };

    initDb();
  }, []);

  return (
    <Provider store={store}>
      <AppShell />
    </Provider>
  );
}
