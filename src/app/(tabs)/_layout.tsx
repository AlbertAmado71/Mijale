import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router/js-tabs';
import { Button, H1 } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { backend } from '../../lib/backend';
import { config } from '../../lib/config';
import { colors, spacing } from '../../lib/theme';

export default function TabsLayout() {
  const { ready, userId, profile, t } = useApp();
  if (ready && !userId) return <Redirect href="/welcome" />;
  if (!ready || !profile) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }
  if (!profile.terms_accepted_at) return <TermsGate />;
  const isContractor = profile.role === 'contractor';

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '800', color: colors.text },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen
        name="quotes"
        options={{
          title: t.tabQuotes,
          href: isContractor ? '/quotes' : null,
          tabBarIcon: ({ color, size }) => <Ionicons name="document-text" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: isContractor ? t.tabMyJobs : t.tabJobs,
          tabBarIcon: ({ color, size }) => <Ionicons name="briefcase" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t.tabProfile,
          tabBarIcon: ({ color, size }) => <Ionicons name="person-circle" color={color as string} size={size} />,
        }}
      />
    </Tabs>
  );
}

/** Accounts created before terms acceptance was required must accept before using the app. */
function TermsGate() {
  const { t, refreshProfile } = useApp();
  const [busy, setBusy] = useState(false);
  const accept = async () => {
    setBusy(true);
    try {
      await backend.acceptTerms();
      await refreshProfile();
    } catch (e) {
      Alert.alert(t.error, (e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl }}>
        <H1>{t.termsGateTitle}</H1>
        <Text style={{ fontSize: 16, lineHeight: 24, color: colors.text, marginBottom: spacing.lg }}>{t.termsGateBody}</Text>
        <Text
          style={{ color: colors.primaryDark, fontWeight: '700', textDecorationLine: 'underline', marginBottom: spacing.xl }}
          onPress={() => Linking.openURL(config.termsUrl)}
        >
          {t.terms}
        </Text>
        <Button title={t.termsGateAccept} onPress={accept} loading={busy} />
        <Button title={t.signOut} variant="ghost" onPress={() => void backend.signOut()} style={{ marginTop: spacing.sm }} />
      </ScrollView>
    </SafeAreaView>
  );
}
