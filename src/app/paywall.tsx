import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, LegalLinks, Muted, Segmented } from '../components/ui';
import { useApp } from '../context/AppContext';
import { useSubscription, type Plan } from '../context/SubscriptionContext';
import { config } from '../lib/config';
import { stateList } from '../lib/measure';
import { colors, radius, spacing } from '../lib/theme';

export default function Paywall() {
  const { t, lang, profile } = useApp();
  const { plan: wanted } = useLocalSearchParams<{ plan?: string }>();
  const { plans, loadingPlans, purchase, restore, trialDaysLeft, isPro, isPlus } = useSubscription();
  const [selected, setSelected] = useState<Plan | null>(null);
  const [busy, setBusy] = useState(false);

  const isContractor = profile?.role === 'contractor';
  const hasPlusPlans = plans.some((p) => p.tier === 'plus');
  const [tier, setTier] = useState<Plan['tier']>(wanted === 'plus' || isPro ? 'plus' : 'pro');
  const shownTier = hasPlusPlans ? tier : 'pro';
  const shown = plans.filter((p) => p.tier === shownTier);

  useEffect(() => {
    if (shown.length && (!selected || selected.tier !== shownTier)) {
      setSelected(shown.find((p) => p.period === 'yearly') ?? shown[0]);
    }
  }, [shown, selected, shownTier]);

  const perks =
    shownTier === 'plus'
      ? // Don't sell aerial measurements while they are switched off.
        [t.plusPerk1, ...(config.measureEnabled ? [t.plusPerk2, t.plusPerk3] : []), t.plusPerk4]
      : isContractor
        ? [t.paywallContractor1, t.paywallContractor2, t.paywallContractor3]
        : [t.paywallWorker1, t.paywallWorker2, t.paywallWorker3];

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const buy = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      if (await purchase(selected)) {
        Alert.alert(selected.tier === 'plus' ? t.thanksPlus : t.thanksPro);
        close();
      }
    } catch (e) {
      Alert.alert(t.purchaseError, (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl }}>
        <Pressable onPress={close} hitSlop={12} style={{ alignSelf: 'flex-end' }}>
          <Ionicons name="close" size={28} color={colors.muted} />
        </Pressable>
        <View style={[s.badge, shownTier === 'plus' && s.badgePlus]}>
          <Ionicons name={shownTier === 'plus' ? 'diamond' : 'star'} size={32} color="#fff" />
        </View>
        <Text style={s.title}>{shownTier === 'plus' ? t.plusTitle : t.paywallTitle}</Text>
        {shownTier === 'plus' && <Muted style={{ textAlign: 'center', marginTop: spacing.xs }}>{config.measureEnabled ? t.plusSub : t.plusSubPhoto}</Muted>}
        {!isPro && trialDaysLeft <= 0 && <Text style={s.over}>{t.paywallTrialOver}</Text>}
        {!isPro && trialDaysLeft > 0 && <Muted style={{ textAlign: 'center' }}>{t.trialActive(trialDaysLeft)}</Muted>}

        {hasPlusPlans && !isPlus && (
          <View style={{ marginTop: spacing.lg }}>
            <Segmented
              options={[
                { value: 'pro', label: t.planRegular },
                { value: 'plus', label: t.plusName },
              ]}
              value={tier}
              onChange={setTier}
            />
          </View>
        )}

        <View style={{ marginVertical: spacing.xl }}>
          {perks.map((p) => (
            <View key={p} style={s.perk}>
              <Ionicons name="checkmark-circle" size={22} color={colors.success} />
              <Text style={s.perkText}>{p}</Text>
            </View>
          ))}
          {shownTier === 'plus' && config.measureEnabled && (
            <Muted style={{ fontSize: 12, lineHeight: 17 }}>{t.measureStates(stateList(lang))}</Muted>
          )}
        </View>

        {loadingPlans ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          shown.map((p) => {
            const active = selected?.id === p.id;
            return (
              <Pressable key={p.id} onPress={() => setSelected(p)} style={[s.plan, active && s.planActive]}>
                <Ionicons
                  name={active ? 'radio-button-on' : 'radio-button-off'}
                  size={22}
                  color={active ? colors.primary : colors.muted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={s.planName}>{p.period === 'yearly' ? t.yearly : t.monthly}</Text>
                  {p.period === 'yearly' && <Text style={s.best}>{t.bestValue}</Text>}
                </View>
                <Text style={s.price}>
                  {p.price}
                  <Text style={s.per}>{p.period === 'yearly' ? t.perYear : t.perMonth}</Text>
                </Text>
              </Pressable>
            );
          })
        )}

        <Button title={t.subscribe} onPress={buy} loading={busy} disabled={!selected} style={{ marginTop: spacing.lg }} />
        <Muted style={{ textAlign: 'center', marginTop: spacing.md, fontSize: 12 }}>{t.cancelAnytime}</Muted>
        <Button
          title={t.restore}
          variant="ghost"
          onPress={async () => {
            try {
              if (await restore()) {
                Alert.alert(t.thanksPro);
                close();
              }
            } catch (e) {
              Alert.alert(t.error, (e as Error).message);
            }
          }}
        />
        <Button title={t.notNow} variant="ghost" onPress={close} />
        <LegalLinks />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  badge: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  badgePlus: { backgroundColor: '#7C3AED' },
  title: { fontSize: 26, fontWeight: '900', textAlign: 'center', color: colors.text },
  over: { textAlign: 'center', color: colors.danger, fontWeight: '700', marginTop: spacing.sm },
  perk: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  perkText: { fontSize: 16, color: colors.text, flex: 1 },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginBottom: spacing.sm,
  },
  planActive: { borderColor: colors.primary, backgroundColor: '#FFF7ED' },
  planName: { fontSize: 17, fontWeight: '700', color: colors.text },
  best: { color: colors.success, fontWeight: '700', fontSize: 12, marginTop: 2 },
  price: { fontSize: 18, fontWeight: '800', color: colors.text },
  per: { fontSize: 13, fontWeight: '500', color: colors.muted },
});
