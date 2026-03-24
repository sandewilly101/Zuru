import { useEffect, useCallback } from 'react';
import { View, ActivityIndicator, Platform } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StripeProvider } from '@stripe/stripe-react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { COLORS } from '../lib/constants';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 5 * 60 * 1000 },
  },
});

function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const { session, user, isInitialized, initialize } = useAuthStore();

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    initialize().then((unsub) => { cleanup = unsub; });
    return () => cleanup?.();
  }, []);

  useEffect(() => {
    if (!isInitialized) return;
    SplashScreen.hideAsync();

    const inAuth = segments[0] === 'auth';
    const inAdmin = segments[0] === 'admin';
    const inPartner = segments[0] === 'partner';

    if (!session) {
      if (!inAuth) router.replace('/auth/login');
      return;
    }

    if (session && user) {
      if (user.role === 'admin' && !inAdmin) {
        router.replace('/admin/');
        return;
      }
      if ((user.role === 'partner' || user.role === 'guide' || user.role === 'artisan') && !inPartner) {
        if (user.role === 'artisan') router.replace('/partner/artisan/');
        else if (user.role === 'guide') router.replace('/partner/guide/');
        else router.replace('/partner/operator/');
        return;
      }
      if (inAuth) {
        if (!user.onboarding_complete) router.replace('/auth/onboarding');
        else router.replace('/tabs/');
      }
    }
  }, [session, user, isInitialized]);

  if (!isInitialized) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const { theme, fetchTheme, subscribeToThemeChanges } = useThemeStore();

  useEffect(() => {
    fetchTheme();
    const unsub = subscribeToThemeChanges();
    return unsub;
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''}>
        <AuthGuard>
          <StatusBar style="dark" backgroundColor={theme.bg} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.bg },
              animation: Platform.OS === 'ios' ? 'default' : 'fade_from_bottom',
            }}
          >
            <Stack.Screen name="auth" options={{ headerShown: false }} />
            <Stack.Screen name="tabs" options={{ headerShown: false }} />
            <Stack.Screen name="partner" options={{ headerShown: false }} />
            <Stack.Screen name="admin" options={{ headerShown: false }} />
            <Stack.Screen name="destination/[slug]" options={{ headerShown: false, animation: 'slide_from_right' }} />
            <Stack.Screen name="experience/[id]" options={{ headerShown: false, animation: 'slide_from_right' }} />
            <Stack.Screen name="accommodation/[id]" options={{ headerShown: false, animation: 'slide_from_right' }} />
            <Stack.Screen name="rental/[id]" options={{ headerShown: false, animation: 'slide_from_right' }} />
            <Stack.Screen name="booking/[id]" options={{ headerShown: false, animation: 'slide_from_bottom' }} />
            <Stack.Screen name="product/[id]" options={{ headerShown: false, animation: 'slide_from_right' }} />
            <Stack.Screen name="ai-planner" options={{ headerShown: false, animation: 'slide_from_bottom' }} />
            <Stack.Screen name="in-trip" options={{ headerShown: false, animation: 'slide_from_bottom' }} />
            <Stack.Screen name="notifications" options={{ headerShown: false, animation: 'slide_from_right' }} />
            <Stack.Screen name="wishlist" options={{ headerShown: false, animation: 'slide_from_right' }} />
            <Stack.Screen name="checkout" options={{ headerShown: false, animation: 'slide_from_bottom' }} />
          </Stack>
        </AuthGuard>
      </StripeProvider>
    </QueryClientProvider>
  );
}
