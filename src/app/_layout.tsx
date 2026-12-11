import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../context/AppContext';
import { SubscriptionProvider } from '../context/SubscriptionContext';
import { colors } from '../lib/theme';

function RootStack() {
  const { t } = useApp();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.primaryDark,
        headerTitleStyle: { color: colors.text, fontWeight: '700' },
        contentStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="quote/new" options={{ title: t.newQuote }} />
      <Stack.Screen name="quote/[id]" options={{ title: t.quotes }} />
      <Stack.Screen name="job/new" options={{ title: t.postJob }} />
      <Stack.Screen name="job/[id]" options={{ title: t.jobs }} />
      <Stack.Screen name="paywall" options={{ presentation: 'modal', headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <SubscriptionProvider>
          <StatusBar style="dark" />
          <RootStack />
        </SubscriptionProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}
