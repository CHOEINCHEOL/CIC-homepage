import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { ParkContentProvider } from '@/store/park-content';
import { ReservationProvider } from '@/store/reservations';
import { ScoreCardProvider } from '@/store/score-card';
import { UiSettingsProvider } from '@/store/ui-settings';

SplashScreen.preventAutoHideAsync();

// 관리자 화면 주소로 바로 들어와도 아래에 홈 탭이 깔리도록 함 (뒤로 가기 가능)
export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <UiSettingsProvider>
        <ParkContentProvider>
          <ReservationProvider>
            <ScoreCardProvider>
              <AnimatedSplashOverlay />
              <Stack>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="admin" options={{ title: '관리자 메뉴', headerBackTitle: '홈' }} />
              </Stack>
            </ScoreCardProvider>
          </ReservationProvider>
        </ParkContentProvider>
      </UiSettingsProvider>
    </ThemeProvider>
  );
}
