import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import { useApp } from '../../context/AppContext';
import { colors } from '../../lib/theme';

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
