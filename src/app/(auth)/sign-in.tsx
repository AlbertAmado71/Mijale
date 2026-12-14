import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Field, H1, Muted, Screen } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { backend } from '../../lib/backend';
import { config, isDemoMode } from '../../lib/config';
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
  const [agreed, setAgreed] = useState(false);
  const role: Role = params.role === 'worker' ? 'worker' : 'contractor';

  const submit = async () => {
    if (!email || password.length < 6 || (mode === 'signup' && !name)) {
      Alert.alert(t.error, t.required);
      return;
    }
    if (mode === 'signup' && !agreed) {
      Alert.alert(t.error, t.acceptTermsRequired);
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
          terms_accepted: agreed,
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
        {mode === 'signup' && (
          <Pressable
            onPress={() => setAgreed((v) => !v)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: agreed }}
            style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', marginBottom: spacing.lg }}
          >
            <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={24} color={colors.primary} />
            <Text style={{ flex: 1, color: colors.text, lineHeight: 20 }}>
              {t.acceptTermsLabel}{' '}
              <Text
                style={{ color: colors.primaryDark, fontWeight: '700', textDecorationLine: 'underline' }}
                onPress={() => Linking.openURL(config.termsUrl)}
              >
                {t.terms}
              </Text>
            </Text>
          </Pressable>
        )}
        <Button
          title={mode === 'signup' ? t.signUp : t.signIn}
          onPress={submit}
          loading={busy}
          disabled={mode === 'signup' && !agreed}
        />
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
