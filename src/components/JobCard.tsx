import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { money } from '../lib/i18n';
import { colors, radius, spacing } from '../lib/theme';
import { tradeIcon, tradeLabel } from '../lib/trades';
import type { Job } from '../lib/types';

/** Show text in the reader's language: the original if it matches, otherwise the translation. */
export function localized(job: Job, lang: 'es' | 'en') {
  const useOrig = job.source_lang === lang;
  return {
    title: useOrig ? job.title : job.title_tr || job.title,
    description: useOrig ? job.description : job.description_tr || job.description,
    translated: !useOrig && !!job.title_tr,
  };
}

export function JobCard({ job }: { job: Job }) {
  const { lang, t } = useApp();
  const loc = localized(job, lang);
  const payLabel = { hour: t.per_hour, day: t.per_day, job: t.per_job }[job.pay_type];
  return (
    <Pressable style={s.card} onPress={() => router.push(`/job/${job.id}`)}>
      <View style={s.row}>
        <View style={s.tradeIcon}>
          <MaterialCommunityIcons name={tradeIcon(job.trade)} size={16} color={colors.primary} />
        </View>
        <Text style={s.trade}>{tradeLabel(job.trade, lang)}</Text>
        {job.status === 'closed' && <Text style={[s.trade, { color: colors.danger }]}>{t.closed}</Text>}
        {job.distance_miles != null && (
          <Text style={s.dist}>
            {job.distance_miles} {t.awayMiles}
          </Text>
        )}
      </View>
      <Text style={s.title}>{loc.title}</Text>
      <Text style={s.desc} numberOfLines={2}>
        {loc.description}
      </Text>
      <View style={[s.row, { marginTop: spacing.sm }]}>
        <Ionicons name="location-outline" size={14} color={colors.muted} />
        <Text style={s.meta}>
          {job.city}
          {job.state ? `, ${job.state}` : ''} {job.zip}
        </Text>
        <View style={{ flex: 1 }} />
        {job.pay_rate > 0 && (
          <Text style={s.pay}>
            {money(job.pay_rate, lang)} <Text style={s.meta}>{payLabel}</Text>
          </Text>
        )}
      </View>
      {loc.translated && (
        <View style={[s.row, { marginTop: 6 }]}>
          <Ionicons name="language" size={12} color={colors.accent} />
          <Text style={[s.meta, { color: colors.accent, fontSize: 12 }]}>{t.autoTranslated}</Text>
        </View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tradeIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trade: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dist: { marginLeft: 'auto', color: colors.muted, fontSize: 12 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text, marginTop: 4 },
  desc: { color: colors.muted, marginTop: 4, lineHeight: 20 },
  meta: { color: colors.muted, fontSize: 13 },
  pay: { fontWeight: '800', color: colors.success, fontSize: 15 },
});
