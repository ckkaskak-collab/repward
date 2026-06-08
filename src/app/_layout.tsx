import { Stack } from 'expo-router';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';

import { AppStateProvider } from '@/state/appState';
import { labColors } from '@/theme/lab';

export default function RootLayout() {
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(labColors.background);
  }, []);

  return (
    <AppStateProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: labColors.background },
        }}
      />
    </AppStateProvider>
  );
}
