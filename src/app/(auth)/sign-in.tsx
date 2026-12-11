import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Field, H1, Muted, Screen } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { backend } from '../../lib/backend';
import { isDemoMode } from '../../lib/config';
import { colors, spacing } from '../../lib/theme';
import type { Role } from '../../lib/types';

export default function SignIn() {
  const params = useLocalSearchParams<{ role?: Role; mode?: 'signup' | 'signin' }>();
  const { t, lang } = useApp();
  const [mode, setMode] = useState<'signup' | 'signin'>(params.mode ?? 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const role: Role = params.role === 'worker' ? 'worker' : 'contractor';

  const submit = async () => {
    if (!email || password.length < 6 || (mode === 'signup' && !name)) {
      Alert.alert(t.error, t.required);
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { needsConfirmation } = await backend.signUp({
          email,
          password,
          full_name: name,
          role,
          language: lang,
        });
        if (needsConfirmation) {
          Alert.alert(t.checkEmail);
          setMode('signin');
          return;
        }
      } else {
        await backend.signIn(email, password);
      }
      router.replace('/');
    } catch (e) {
      Alert.alert(t.error, (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <Screen>
        <Pressable onPress={() => router.back()} style={{ marginBottom: spacing.lg }}>
          <Text style={{ color: colors.primaryDark, fontWeight: '600' }}>‹ MiJale</Text>
        </Pressable>
        <H1>{mode === 'signup' ? t.signUp : t.signIn}</H1>
        {mode === 'signup' && (
          <Muted style={{ marginBottom: spacing.lg }}>
            {role === 'contractor' ? t.roleContractor : t.roleWorker} · {t.trialNote}
          </Muted>
        )}
        {mode === 'signup' && (
          <Field label={t.fullName} value={name} onChangeText={setName} autoComplete="name" />
        )}
        <Field
          label={t.email}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />
        <Field
          label={t.password}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
        />
        <Button title={mode === 'signup' ? t.signUp : t.signIn} onPress={submit} loading={busy} />
        <Button
          variant="ghost"
          title={mode === 'signup' ? t.haveAccount : t.noAccount}
          onPress={() => setMode(mode === 'signup' ? 'signin' : 'signup')}
          style={{ marginTop: spacing.sm }}
        />
        {isDemoMode && (
          <View style={{ marginTop: spacing.xl }}>
            <Muted style={{ textAlign: 'center' }}>{t.demoMode}</Muted>
          </View>
        )}
      </Screen>
    </SafeAreaView>
  );
}
