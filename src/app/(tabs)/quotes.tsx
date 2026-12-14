import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Button, Empty, TrialBanner } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { useSubscription } from '../../context/SubscriptionContext';
import { backend } from '../../lib/backend';
import { money } from '../../lib/i18n';
import { quoteTotals } from '../../lib/quote';
import { colors, quoteStatusColor as statusColor, radius, spacing } from '../../lib/theme';
import { tradeIcon, tradeLabel } from '../../lib/trades';
import type { Quote } from '../../lib/types';

export default function Quotes() {
  const { t, lang } = useApp();
  const { hasAccess } = useSubscription();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setQuotes(await backend.listQuotes());
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const newQuote = () => (hasAccess ? router.push('/quote/new') : router.push('/paywall'));

  return (
    <View style={{ flex: 1, padding: spacing.lg }}>
      <TrialBanner />
      <Button title={t.newQuote} icon="add-circle" onPress={newQuote} style={{ marginBottom: spacing.lg }} />
      <FlatList
        data={quotes}
        keyExtractor={(q) => q.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        ListEmptyComponent={loading ? undefined : <Empty icon="document-text-outline" text={t.noQuotes} />}
        renderItem={({ item: q }) => {
          const { total } = quoteTotals(q.items, q.tax_rate);
          return (
            <Pressable
              style={s.item}
              onPress={() => router.push(`/quote/${q.id}`)}
              accessibilityLabel={`${tradeLabel(q.trade || 'general', lang)}, ${q.customer_name}`}
            >
              <View style={s.icon}>
                <MaterialCommunityIcons name={tradeIcon(q.trade)} size={24} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.title} numberOfLines={1}>
                  {q.customer_name}
                </Text>
                <Text style={s.sub} numberOfLines={1}>
                  #{q.quote_number} · {q.title}
                </Text>
                <View style={[s.badge, { backgroundColor: statusColor[q.status] }]}>
                  <Text style={s.badgeText}>{t[`status_${q.status}`]}</Text>
                </View>
              </View>
              <Text style={s.total}>{money(total, lang)}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { color: colors.muted, marginTop: 2 },
  total: { fontWeight: '800', fontSize: 16, color: colors.text },
  badge: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, marginTop: 6 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
});
