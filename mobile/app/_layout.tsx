import { Stack, type NativeStackNavigationOptions } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { useReduceMotion } from '../components/motion/useMotion';
import BottomBar from '../components/ui/BottomBar';
import EmptyState from '../components/ui/EmptyState';
import { useGutter } from '../components/ui/theme';
import { TABS } from '../components/ui/navigation';
import ToastHost from '../components/ui/ToastHost';
import { PushNotificationProvider } from '../components/PushNotificationProvider';
import { recoverFromInvalidRefreshToken } from '../lib/supabase';
import { queryClient, startCache } from '../lib/cache';
import { prefetchHome } from '../lib/queries';
import { Colors } from '../constants/Colors';
import { FontAssets } from '../constants/Typography';

// Keep splash screen visible while loading fonts
SplashScreen.preventAutoHideAsync();

// Session recovery runs while fonts load, and Home's data starts loading right after it.
const bootstrapped = recoverFromInvalidRefreshToken()
  .then(() => startCache(prefetchHome))
  .catch((error) => console.error('Startup error:', error));

const screenOptions: NativeStackNavigationOptions = {
  headerShown: false,
  contentStyle: { backgroundColor: Colors.background },
  animation: 'slide_from_right',
  animationDuration: 250,
  gestureEnabled: true,
  fullScreenGestureEnabled: true,
};

const tabOptions: NativeStackNavigationOptions = { animation: 'fade', animationDuration: 120, gestureEnabled: false };
const fadeOptions: NativeStackNavigationOptions = { animation: 'fade', animationDuration: 200, gestureEnabled: false };
const stillOptions: NativeStackNavigationOptions = { ...screenOptions, animation: 'none' };
const stillTabOptions: NativeStackNavigationOptions = { ...tabOptions, animation: 'none' };
const edgeSwipeOptions: NativeStackNavigationOptions = { fullScreenGestureEnabled: false };

const DETAIL_ROUTES = [
  'auth/login', 'auth/signup', 'auth/forgot-password', 'auth/reset-password', 'delete-account',
  'signals/[id]', 'analysis/[id]', 'mentorship', 'events/index', 'events/[id]', 'one-on-one',
  'calculator', 'calendar', 'sentiment', 'help', 'notifications', 'notification-preferences',
  'terms', 'privacy', 'about', 'faq', 'tips',
];

/** Screens with their own horizontal scrolling keep only the edge swipe back. */
const EDGE_SWIPE_ONLY = ['calendar', 'events/index', 'faq'];

function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  const gutter = useGutter();
  return (
    <View style={[styles.errorContainer, { padding: gutter }]}>
      <EmptyState tone="error" title="Something went wrong" description={error.message} action={{ label: 'Try again', onPress: resetErrorBoundary }} style={{ alignSelf: 'stretch' }} />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(FontAssets);

  const [bootstrapReady, setBootstrapReady] = useState(false);
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (fontError) {
      console.error('Font loading error:', fontError);
    }
  }, [fontError]);

  /* Hide splash and mount tree only after auth storage is validated. Otherwise PushNotificationProvider
   * and other code race getSession() with recoverFromInvalidRefreshToken and LogBox shows refresh errors. */
  useEffect(() => {
    let cancelled = false;
    bootstrapped.then(() => {
      if (!cancelled) setBootstrapReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const ready = bootstrapReady && (fontsLoaded || Boolean(fontError));

  // Keep the native splash up until the first screen has mounted beneath it.
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <SafeAreaProvider>
          <StatusBar style="light" />
          <QueryClientProvider client={queryClient}>
            <PushNotificationProvider>
              <View style={styles.root}>
                <Stack
                  screenOptions={reduceMotion ? stillOptions : screenOptions}
                  layout={({ state, children }) => <BottomBar stack={state.routes.slice(0, state.index + 1).map((r) => r.name)}>{children}</BottomBar>}
                >
                  <Stack.Screen name="index" options={fadeOptions} />
                  {TABS.map((tab) => (
                    <Stack.Screen key={tab.name} name={tab.name} options={reduceMotion ? stillTabOptions : tabOptions} />
                  ))}
                  {DETAIL_ROUTES.map((name) => (
                    <Stack.Screen key={name} name={name} options={EDGE_SWIPE_ONLY.includes(name) ? edgeSwipeOptions : undefined} />
                  ))}
                </Stack>
                <ToastHost />
              </View>
            </PushNotificationProvider>
          </QueryClientProvider>
        </SafeAreaProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  errorContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
