import { Redirect, Stack } from 'expo-router';
import { useApp } from '../../context/AppContext';
import { colors } from '../../lib/theme';

export default function AuthLayout() {
  const { userId, profile } = useApp();
  if (userId && profile) return <Redirect href="/" />;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    />
  );
}
