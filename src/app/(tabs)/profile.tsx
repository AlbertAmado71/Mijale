import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button, Card, Chip, Field, H2, LegalLinks, Muted, Screen, Segmented } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { useSubscription } from '../../context/SubscriptionContext';
import { backend, type BlockedUser } from '../../lib/backend';
import { isDemoMode } from '../../lib/config';
import { colors, spacing } from '../../lib/theme';
import { TRADES } from '../../lib/trades';
import type { Lang } from '../../lib/types';

export default function ProfileTab() {
  const { t, lang, setLang, profile, updateProfile } = useApp();
  const { isPro, trialDaysLeft, restore, manage } = useSubscription();
  const [form, setForm] = useState({
    full_name: '',
    business_name: '',
    license_number: '',
    phone: '',
    city: '',
    zip: '',
    trades: [] as string[],
  });
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState<BlockedUser[]>([]);

  useFocusEffect(
    useCallback(() => {
      backend.listBlocked().then(setBlocked).catch(() => setBlocked([]));
    }, []),
  );

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name,
        business_name: profile.business_name,
        license_number: profile.license_number,
        phone: profile.phone,
        city: profile.city,
        zip: profile.zip,
        trades: profile.trades ?? [],
      });
    }
  }, [profile]);

  if (!profile) return null;
  const isContractor = profile.role === 'contractor';
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const toggleTrade = (k: string) =>
    setForm((f) => ({
      ...f,
      trades: f.trades.includes(k) ? f.trades.filter((x) => x !== k) : [...f.trades, k],
    }));

  const save = async () => {
    setBusy(true);
    try {
      await updateProfile(form);
      Alert.alert(t.saved);
    } catch (e) {
      Alert.alert(t.error, (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Card style={{ backgroundColor: isPro ? colors.accentSoft : colors.primarySoft, borderWidth: 0 }}>
        <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{t.subscription}</Text>
        <Text style={{ marginTop: 4, color: colors.text }}>
          {isPro ? t.proActive : trialDaysLeft > 0 ? t.trialActive(trialDaysLeft) : t.trialOver}
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
          {isPro ? (
            !isDemoMode && <Button title={t.manage} variant="secondary" onPress={() => void manage()} style={{ flex: 1 }} />
          ) : (
            <Button title={t.subscribe} onPress={() => router.push('/paywall')} style={{ flex: 1 }} />
          )}
          <Button
            title={t.restore}
            variant="ghost"
            onPress={async () => {
              try {
                const ok = await restore();
                if (ok) Alert.alert(t.thanksPro);
              } catch (e) {
                Alert.alert(t.error, (e as Error).message);
              }
            }}
          />
        </View>
      </Card>

      <H2>{t.language}</H2>
      <Segmented<Lang>
        value={lang}
        onChange={(l) => void setLang(l)}
        options={[
          { value: 'es', label: 'Español' },
          { value: 'en', label: 'English' },
        ]}
      />

      <H2>{t.profile}</H2>
      <Muted style={{ marginBottom: spacing.md }}>{profile.email}</Muted>
      <Field label={t.fullName} value={form.full_name} onChangeText={set('full_name')} />
      {isContractor && (
        <>
          <Field label={t.businessName} value={form.business_name} onChangeText={set('business_name')} />
          <Field label={t.license} value={form.license_number} onChangeText={set('license_number')} />
        </>
      )}
      <Field label={t.phone} value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Field label={t.city} value={form.city} onChangeText={set('city')} style={{ flex: 2 }} />
        <Field label={t.zip} value={form.zip} onChangeText={set('zip')} keyboardType="number-pad" style={{ flex: 1 }} />
      </View>

      <Text style={{ fontWeight: '600', color: colors.muted, marginBottom: 6 }}>{t.myTrades}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg }}>
        {TRADES.map((tr) => (
          <View key={tr.key} style={{ marginRight: -spacing.sm }}>
            <Chip icon={tr.icon} label={tr[lang]} active={form.trades.includes(tr.key)} onPress={() => toggleTrade(tr.key)} />
          </View>
        ))}
      </View>

      <Button title={t.save} onPress={save} loading={busy} />
      <H2>{t.blockedUsers}</H2>
      {blocked.length === 0 ? (
        <Muted style={{ marginBottom: spacing.md }}>{t.noBlocked}</Muted>
      ) : (
        blocked.map((b) => (
          <Card key={b.blocked_id} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, fontWeight: '600', color: colors.text }}>{b.blocked_name || '—'}</Text>
            <Text
              style={{ color: colors.primaryDark, fontWeight: '700' }}
              onPress={async () => {
                try {
                  await backend.unblockUser(b.blocked_id);
                  setBlocked((list) => list.filter((x) => x.blocked_id !== b.blocked_id));
                } catch (e) {
                  Alert.alert(t.error, (e as Error).message);
                }
              }}
            >
              {t.unblock}
            </Text>
          </Card>
        ))
      )}

      <Button
        title={t.signOut}
        variant="ghost"
        onPress={() => void backend.signOut()}
        style={{ marginTop: spacing.lg }}
      />
      <Button
        title={t.deleteAccount}
        variant="ghost"
        onPress={() =>
          Alert.alert(t.deleteAccount, t.deleteAccountConfirm, [
            { text: t.cancel, style: 'cancel' },
            {
              text: t.deleteAccount,
              style: 'destructive',
              onPress: async () => {
                try {
                  await backend.deleteAccount();
                } catch (e) {
                  Alert.alert(t.error, (e as Error).message);
                }
              },
            },
          ])
        }
      />
      <LegalLinks />
    </Screen>
  );
}
