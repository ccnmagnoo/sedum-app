import '@/i18n';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { appFonts, FONT_LOAD_TIMEOUT_MS } from '@/config/fonts';
import { DatabaseGate } from '@/db/DatabaseGate';
import { AppSync } from '@/services/AppSync';
import { SnapshotProvider } from '@/services/SnapshotProvider';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync();

const fill = { flex: 1 } as const;

function RootStack() {
  const { colors, scheme } = useTheme();
  const { t } = useTranslation(['common', 'plants', 'settings']);
  // Native headers and sheets (D-13); content is ours.
  const sheet = { presentation: 'formSheet' as const, sheetAllowedDetents: [0.6, 1], sheetGrabberVisible: true, headerShown: false };
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.primary,
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false, presentation: 'fullScreenModal' }} />
        <Stack.Screen name="add-plant" options={{ presentation: 'modal', title: t('plants:add.title') }} />
        <Stack.Screen name="plant/[id]" options={{ title: '' }} />
        <Stack.Screen name="plant/edit/[id]" options={{ presentation: 'modal', title: t('plants:detail.fineTuneTitle') }} />
        <Stack.Screen name="still-wet" options={sheet} />
        <Stack.Screen name="quick" options={sheet} />
        <Stack.Screen name="spaces" options={{ title: t('settings:spaces.title') }} />
        <Stack.Screen name="dev/gallery" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  const [timedOut, setTimedOut] = useState(false);
  const ready = fontsLoaded || !!fontError || timedOut;

  useEffect(() => {
    const id = setTimeout(() => setTimedOut(true), FONT_LOAD_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <GestureHandlerRootView style={fill}>
      <SafeAreaProvider>
        <ThemeProvider>
          <DatabaseGate>
            <SnapshotProvider>
              <AppSync />
              <RootStack />
            </SnapshotProvider>
          </DatabaseGate>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
