import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Alert, Image, Platform, Pressable, Text, View } from 'react-native';
import { Button, Card, Chip, Field, H2, LegalLinks, Muted, Screen, Segmented } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { useSubscription } from '../../context/SubscriptionContext';
import { backend, type BlockedUser } from '../../lib/backend';
import { isDemoMode } from '../../lib/config';
import { pickLogo, type LogoSource } from '../../lib/logo';
import { colors, radius, spacing } from '../../lib/theme';
import { TRADES } from '../../lib/trades';
import type { Lang } from '../../lib/types';

export default function ProfileTab() {
  const { t, lang, setLang, profile, updateProfile } = useApp();
  const { isPro, trialDaysLeft, restore, manage } = useSubscription();
  const [form, setForm] = useState({
    full_name: '',
    business_name: '',
    license_number: '',
    business_address: '',
    business_email: '',
    website: '',
    phone: '',
    city: '',
    zip: '',
    trades: [] as string[],
  });
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState<BlockedUser[]>([]);
  const [logo, setLogo] = useState<string | null>(null);
  const [logoBusy, setLogoBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      backend.listBlocked().then(setBlocked).catch(() => setBlocked([]));
      backend.getLogo().then(setLogo).catch(() => setLogo(null));
    }, []),
  );

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name,
        business_name: profile.business_name,
        license_number: profile.license_number,
        business_address: profile.business_address ?? '',
        business_email: profile.business_email ?? '',
        website: profile.website ?? '',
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

  const changeLogo = async (source: LogoSource | null) => {
    setLogoBusy(true);
    try {
      const dataUrl = source ? await pickLogo(source) : null;
      if (source && !dataUrl) return; // cancelled
      await backend.setLogo(dataUrl);
      setLogo(dataUrl);
    } catch (e) {
      const msg = (e as Error).message;
      Alert.alert(
        t.error,
        msg === 'PERMISSION_DENIED' ? t.logoPermission : msg === 'LOGO_TOO_LARGE' ? t.logoTooLarge : msg,
      );
    } finally {
      setLogoBusy(false);
    }
  };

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

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/negocio')}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: '#FDBA74',
          borderRadius: radius.md,
          padding: spacing.md,
          marginTop: spacing.md,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="business" size={24} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{t.businessGuide}</Text>
          <Muted>{t.businessGuideSub}</Muted>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.primary} />
      </Pressable>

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

      {isContractor && (
        <>
          <H2>{t.letterhead}</H2>
          <Muted style={{ marginBottom: spacing.md }}>{t.letterheadHint}</Muted>
          <Card style={{ alignItems: 'center' }}>
            <View
              style={{
                width: 200,
                height: 100,
                borderRadius: radius.md,
                borderWidth: 1,
                borderStyle: logo ? 'solid' : 'dashed',
                borderColor: colors.border,
                backgroundColor: '#fff',
                alignItems: 'center',
                justifyContent: 'center',
                padding: spacing.sm,
              }}
            >
              {logo ? (
                <Image
                  source={{ uri: logo }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="contain"
                  accessibilityLabel={t.logo}
                />
              ) : (
                <Muted>{t.noLogo}</Muted>
              )}
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button
                title={t.chooseLogo}
                icon="image-outline"
                variant="secondary"
                loading={logoBusy}
                onPress={() => void changeLogo('library')}
              />
              {Platform.OS !== 'web' && (
                <Button
                  title={t.takeLogoPhoto}
                  icon="camera-outline"
                  variant="secondary"
                  disabled={logoBusy}
                  onPress={() => void changeLogo('camera')}
                />
              )}
            </View>
            {logo ? (
              <Button title={t.removeLogo} variant="ghost" disabled={logoBusy} onPress={() => void changeLogo(null)} />
            ) : null}
          </Card>
          <Field label={t.businessName} value={form.business_name} onChangeText={set('business_name')} />
          <Field label={t.license} value={form.license_number} onChangeText={set('license_number')} />
          <Field label={t.businessAddress} value={form.business_address} onChangeText={set('business_address')} multiline />
          <Field
            label={t.businessEmail}
            value={form.business_email}
            onChangeText={set('business_email')}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Field
            label={t.website}
            value={form.website}
            onChangeText={set('website')}
            keyboardType="url"
            autoCapitalize="none"
          />
        </>
      )}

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
