import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import {
  ActivityIndicator,
  Linking,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { useSubscription } from '../context/SubscriptionContext';
import { config } from '../lib/config';
import { TRADES, type TradeIconName } from '../lib/trades';
import { colors, radius, spacing } from '../lib/theme';

export function Screen({
  children,
  scroll = true,
  padded = true,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
}) {
  const inner = padded ? { padding: spacing.lg, paddingBottom: spacing.xxl * 2 } : undefined;
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {scroll ? (
        <ScrollView contentContainerStyle={inner} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner]}>{children}</View>
      )}
    </KeyboardAvoidingView>
  );
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: BtnVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}) {
  const bg =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
        ? colors.danger
        : variant === 'secondary'
          ? colors.primarySoft
          : 'transparent';
  const fg = variant === 'primary' || variant === 'danger' ? '#fff' : colors.primaryDark;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon && <Ionicons name={icon} size={18} color={fg} style={{ marginRight: 8 }} />}
          <Text style={[styles.btnText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  style,
  ...props
}: TextInputProps & { label?: string; style?: ViewStyle }) {
  return (
    <View style={[{ marginBottom: spacing.md }, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.muted}
        {...props}
        style={[styles.input, props.multiline && { minHeight: 90, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function H1({ children }: { children: React.ReactNode }) {
  return <Text style={styles.h1}>{children}</Text>;
}
export function H2({ children }: { children: React.ReactNode }) {
  return <Text style={styles.h2}>{children}</Text>;
}
export function Muted({ children, style }: { children: React.ReactNode; style?: object }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

export function Chip({
  label,
  active,
  onPress,
  icon,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  /** Optional trade icon shown before the label. */
  icon?: TradeIconName;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}
    >
      {icon && <MaterialCommunityIcons name={icon} size={16} color={active ? '#fff' : colors.primary} />}
      <Text style={[styles.chipText, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.seg}>
      {options.map((o) => (
        <Pressable
          key={String(o.value)}
          onPress={() => onChange(o.value)}
          style={[styles.segItem, value === o.value && styles.segActive]}
        >
          <Text style={[styles.segText, value === o.value && { color: colors.text, fontWeight: '700' }]}>
            {o.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function TradePicker({
  value,
  onChange,
  allowAll,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
  allowAll?: boolean;
}) {
  const { lang, t } = useApp();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0, marginBottom: spacing.md }}
      contentContainerStyle={{ alignItems: 'center' }}
    >
      {allowAll && <Chip label={t.allTrades} active={!value} onPress={() => onChange(null)} />}
      {TRADES.map((tr) => (
        <Chip key={tr.key} icon={tr.icon} label={tr[lang]} active={value === tr.key} onPress={() => onChange(tr.key)} />
      ))}
    </ScrollView>
  );
}

export function TrialBanner() {
  const { t } = useApp();
  const { isPro, trialDaysLeft } = useSubscription();
  if (isPro) return null;
  const over = trialDaysLeft <= 0;
  return (
    <Pressable
      onPress={() => router.push('/paywall')}
      style={[styles.banner, over && { backgroundColor: colors.danger }]}
    >
      <Ionicons name={over ? 'lock-closed' : 'time-outline'} size={16} color="#fff" />
      <Text style={styles.bannerText}>{over ? t.trialOver : t.trialActive(trialDaysLeft)}</Text>
      <Text style={[styles.bannerText, { fontWeight: '800', flexGrow: 0 }]}>{t.subscribe} ›</Text>
    </Pressable>
  );
}

/** Terms of Use and Privacy Policy links (required on subscription screens by the App Store). */
export function LegalLinks() {
  const { t } = useApp();
  const link = { color: colors.muted, fontSize: 12, textDecorationLine: 'underline' as const };
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.lg, marginTop: spacing.md }}>
      <Text style={link} onPress={() => Linking.openURL(config.termsUrl)}>
        {t.terms}
      </Text>
      <Text style={link} onPress={() => Linking.openURL(config.privacyUrl)}>
        {t.privacy}
      </Text>
      {config.supportEmail ? (
        <Text style={link} onPress={() => Linking.openURL(`mailto:${config.supportEmail}`)}>
          {t.support}
        </Text>
      ) : null}
    </View>
  );
}

export function Empty({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={{ alignItems: 'center', padding: spacing.xxl }}>
      <Ionicons name={icon} size={48} color={colors.border} />
      <Muted style={{ textAlign: 'center', marginTop: spacing.md }}>{text}</Muted>
    </View>
  );
}

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: {
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  btnText: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', color: colors.muted, marginBottom: 6 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    fontSize: 16,
    color: colors.text,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  h1: { fontSize: 26, fontWeight: '800', color: colors.text, marginBottom: spacing.sm },
  h2: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: spacing.sm, marginTop: spacing.md },
  muted: { color: colors.muted, fontSize: 14 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginRight: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipText: { color: colors.text, fontWeight: '600', fontSize: 14 },
  seg: {
    flexDirection: 'row',
    backgroundColor: colors.border,
    borderRadius: radius.md,
    padding: 3,
    marginBottom: spacing.md,
  },
  segItem: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: radius.sm },
  segActive: { backgroundColor: colors.card },
  segText: { color: colors.muted, fontWeight: '600' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  bannerText: { color: '#fff', fontWeight: '600', flexShrink: 1, flexGrow: 1 },
});
