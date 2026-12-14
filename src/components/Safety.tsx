import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import { Alert, Modal, Pressable, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { backend, type ReportInput, type ReportReason } from '../lib/backend';
import { colors, radius, spacing } from '../lib/theme';

interface SheetOption {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  danger?: boolean;
  onPress: () => void | Promise<void>;
}
interface Sheet {
  title: string;
  body?: string;
  options: SheetOption[];
}

/**
 * Report / block actions for user-generated content (App Store guideline 1.2).
 * Render `sheet` once in the screen, then call `report(...)` or `block(...)`.
 */
export function useSafetyActions() {
  const { t } = useApp();
  const [current, setCurrent] = useState<Sheet | null>(null);
  const close = () => setCurrent(null);

  const run = async (fn: () => Promise<void>, doneMsg: string, onDone?: () => void) => {
    close();
    try {
      await fn();
      Alert.alert(doneMsg);
      onDone?.();
    } catch (e) {
      Alert.alert(t.error, (e as Error).message);
    }
  };

  const report = useCallback(
    (input: Omit<ReportInput, 'reason'>, onDone?: () => void) => {
      const reasons: [ReportReason, string][] = [
        ['offensive', t.reportOffensive],
        ['spam', t.reportSpam],
        ['scam', t.reportScam],
        ['other', t.reportOther],
      ];
      setCurrent({
        title: t.reportTitle,
        options: reasons.map(([reason, label]) => ({
          label,
          onPress: () => run(() => backend.report({ ...input, reason }), t.reportThanks, onDone),
        })),
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const block = useCallback(
    (userId: string, name: string, onDone?: () => void) => {
      setCurrent({
        title: t.blockTitle(name),
        body: t.blockBody,
        options: [
          {
            label: t.block,
            icon: 'ban',
            danger: true,
            onPress: () => run(() => backend.blockUser(userId, name), t.blockDone, onDone),
          },
        ],
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const sheet = (
    <Modal visible={!!current} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={close} />
      {current && (
        <View
          style={{
            backgroundColor: colors.card,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            padding: spacing.lg,
            paddingBottom: spacing.xl * 1.5,
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: spacing.sm }}>
            {current.title}
          </Text>
          {current.body ? (
            <Text style={{ color: colors.muted, lineHeight: 20, marginBottom: spacing.md }}>{current.body}</Text>
          ) : null}
          {current.options.map((o) => (
            <Pressable
              key={o.label}
              onPress={() => void o.onPress()}
              accessibilityRole="button"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                paddingVertical: 14,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              {o.icon && <Ionicons name={o.icon} size={20} color={o.danger ? colors.danger : colors.text} />}
              <Text style={{ fontSize: 16, fontWeight: '600', color: o.danger ? colors.danger : colors.text }}>
                {o.label}
              </Text>
            </Pressable>
          ))}
          <Pressable
            onPress={close}
            accessibilityRole="button"
            style={{ paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.border }}
          >
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.muted, textAlign: 'center' }}>{t.cancel}</Text>
          </Pressable>
        </View>
      )}
    </Modal>
  );

  return { report, block, sheet };
}

/** Small "Report · Block" link row shown under user content. */
export function SafetyLinks({ onReport, onBlock }: { onReport: () => void; onBlock: () => void }) {
  const { t } = useApp();
  const link = { color: colors.muted, fontSize: 13, fontWeight: '600' as const };
  return (
    <View style={{ flexDirection: 'row', gap: spacing.lg, marginTop: spacing.md }}>
      <Pressable onPress={onReport} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Ionicons name="flag-outline" size={14} color={colors.muted} />
        <Text style={link}>{t.report}</Text>
      </Pressable>
      <Pressable onPress={onBlock} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Ionicons name="ban-outline" size={14} color={colors.muted} />
        <Text style={link}>{t.block}</Text>
      </Pressable>
    </View>
  );
}
