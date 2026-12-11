import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { colors } from '../lib/theme';

export default function Index() {
  const { ready, userId, profile } = useApp();
  if (!ready || (userId && !profile)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }
  if (!userId) return <Redirect href="/welcome" />;
  return <Redirect href={profile?.role === 'contractor' ? '/quotes' : '/jobs'} />;
}
