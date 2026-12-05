import {
  RadioCanadaBig_400Regular,
  RadioCanadaBig_500Medium,
  RadioCanadaBig_600SemiBold,
  RadioCanadaBig_700Bold,
} from '@expo-google-fonts/radio-canada-big';
import { SplineSansMono_500Medium, SplineSansMono_600SemiBold } from '@expo-google-fonts/spline-sans-mono';
import { WixMadeforDisplay_700Bold, WixMadeforDisplay_800ExtraBold } from '@expo-google-fonts/wix-madefor-display';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppProvider, useApp } from '@/lib/store';
import { colors } from '@/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    WixMadeforDisplay_700Bold,
    WixMadeforDisplay_800ExtraBold,
    RadioCanadaBig_400Regular,
    RadioCanadaBig_500Medium,
    RadioCanadaBig_600SemiBold,
    RadioCanadaBig_700Bold,
    SplineSansMono_500Medium,
    SplineSansMono_600SemiBold,
  });
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <RootNavigator fontsReady={loaded || fontError !== null} />
      </AppProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator({ fontsReady }: { fontsReady: boolean }) {
  const { ready, settings } = useApp();
  const show = fontsReady && ready;
  useEffect(() => {
    if (show) void SplashScreen.hideAsync();
  }, [show]);
  if (!show) return null;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={settings.setupDone}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="alerts" />
        <Stack.Screen name="valve" />
        <Stack.Screen name="leaderboard" />
      </Stack.Protected>
      <Stack.Protected guard={!settings.setupDone}>
        <Stack.Screen name="setup" />
      </Stack.Protected>
    </Stack>
  );
}
