import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../context/AppContext';
import { SubscriptionProvider } from '../context/SubscriptionContext';
import { isMisconfiguredRelease } from '../lib/config';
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
        // Arrow only: iOS would otherwise show the previous route's name, "(tabs)".
        headerBackButtonDisplayMode: 'minimal',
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

function Misconfigured() {
  const { t } = useApp();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: colors.bg }}>
      <Text style={{ fontSize: 16, textAlign: 'center', color: colors.text }}>{t.misconfigured}</Text>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <SubscriptionProvider>
          <StatusBar style="dark" />
          {isMisconfiguredRelease ? <Misconfigured /> : <RootStack />}
        </SubscriptionProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}
