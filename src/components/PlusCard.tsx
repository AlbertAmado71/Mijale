// Entry card for a Contractor Plus feature, with a PLUS badge (or "included in your trial").
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { useSubscription } from '../context/SubscriptionContext';
import { colors, radius, spacing } from '../lib/theme';

export const PLUS_COLOR = '#7C3AED';

export function PlusCard({
  icon,
  title,
  sub,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  sub: string;
  onPress: () => void;
}) {
  const { t } = useApp();
  const { isPlus, hasPlus } = useSubscription();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.9 }]}>
      <View style={s.icon}>
        <Ionicons name={icon} size={24} color="#fff" />
      </View>
      <View style={{ flex: 1 }}>
        <View style={s.row}>
          <Text style={s.title}>{title}</Text>
          <View style={s.badge}>
            <Text style={s.badgeText}>{t.plusBadge}</Text>
          </View>
        </View>
        <Text style={s.sub}>{sub}</Text>
        {hasPlus && !isPlus && <Text style={s.trial}>{t.plusIncludedTrial}</Text>}
      </View>
      <Ionicons name={hasPlus ? 'chevron-forward' : 'lock-closed'} size={20} color={PLUS_COLOR} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: '#F5F3FF',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#C4B5FD',
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: PLUS_COLOR, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  badge: { backgroundColor: PLUS_COLOR, borderRadius: radius.pill, paddingHorizontal: 7, paddingVertical: 1 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  sub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  trial: { fontSize: 12, color: PLUS_COLOR, fontWeight: '700', marginTop: 3 },
});
