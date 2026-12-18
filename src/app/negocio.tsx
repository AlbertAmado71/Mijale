// "Abre tu negocio": a free step-by-step guide to register a business in the user's state.
// MiJale does not file anything: each step links to the official government site.
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Chip, Muted, Screen, Segmented } from '../components/ui';
import { useApp } from '../context/AppContext';
import {
  BUSINESS_STATES,
  businessSteps,
  BUSINESS_TEXT,
  stateFromZip,
  type BizType,
  type BizStep,
} from '../lib/business';
import { colors, radius, spacing } from '../lib/theme';

const STORE_KEY = 'mijale.business.v1';
type Saved = { state: string | null; type: BizType; done: Record<string, boolean> };

export default function BusinessGuide() {
  const { lang, profile } = useApp();
  const T = BUSINESS_TEXT[lang];
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    void AsyncStorage.getItem(STORE_KEY).then((raw) => {
      const s: Saved | null = raw ? JSON.parse(raw) : null;
      setSaved(s ?? { state: stateFromZip(profile?.zip ?? ''), type: 'llc', done: {} });
    });
    // Only on open: the profile zip just picks the first suggestion.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (patch: Partial<Saved>) =>
    setSaved((cur) => {
      const next = { ...(cur as Saved), ...patch };
      void AsyncStorage.setItem(STORE_KEY, JSON.stringify(next));
      return next;
    });

  const st = BUSINESS_STATES.find((s) => s.code === saved?.state) ?? null;
  const steps = useMemo(() => (saved ? businessSteps(saved.type, st, lang) : []), [saved, st, lang]);
  if (!saved) return null;

  const key = (id: string) => `${saved.state ?? 'other'}:${saved.type}:${id}`;
  const doneCount = steps.filter((s) => saved.done[key(s.id)]).length;

  return (
    <Screen>
      <View style={s.hero}>
        <View style={s.heroIcon}>
          <Ionicons name="business" size={30} color="#fff" />
        </View>
        <Text style={s.heroTitle}>{T.title}</Text>
        <Text style={s.heroSub}>{T.subtitle}</Text>
      </View>

      <Text style={s.h}>{T.whichState}</Text>
      <View style={s.chips}>
        {BUSINESS_STATES.map((x) => (
          <Chip key={x.code} label={x.name} active={saved.state === x.code} onPress={() => update({ state: x.code })} />
        ))}
        <Chip label={T.otherState} active={saved.state === null} onPress={() => update({ state: null })} />
      </View>

      <Text style={s.h}>{T.howStart}</Text>
      <Segmented<BizType>
        value={saved.type}
        onChange={(type) => update({ type })}
        options={[
          { value: 'dba', label: T.dbaShort },
          { value: 'llc', label: T.llcShort },
        ]}
      />
      <Card style={{ marginTop: spacing.sm }}>
        <Compare T={T} state={st} lang={lang} />
      </Card>

      <View style={s.progressRow}>
        <Text style={s.h}>{T.steps}</Text>
        <Text style={s.progress}>{T.progress(doneCount, steps.length)}</Text>
      </View>
      <View style={s.bar}>
        <View style={[s.barFill, { width: `${steps.length ? (doneCount / steps.length) * 100 : 0}%` }]} />
      </View>

      {steps.map((step, i) => (
        <StepCard
          key={step.id}
          n={i + 1}
          step={step}
          done={!!saved.done[key(step.id)]}
          doneLabel={T.done}
          markLabel={T.markDone}
          onToggle={() => update({ done: { ...saved.done, [key(step.id)]: !saved.done[key(step.id)] } })}
        />
      ))}

      {profile?.role === 'contractor' && (
        <Pressable style={s.mijale} onPress={() => router.push('/(tabs)/profile')}>
          <Ionicons name="document-text" size={24} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '800', color: colors.text }}>{T.letterheadTitle}</Text>
            <Muted>{T.letterheadSub}</Muted>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.primary} />
        </Pressable>
      )}

      <Muted style={s.disclaimer}>{T.disclaimer}</Muted>
    </Screen>
  );
}

function Compare({ T, state, lang }: { T: (typeof BUSINESS_TEXT)['es']; state: (typeof BUSINESS_STATES)[number] | null; lang: 'es' | 'en' }) {
  const rows: [string, string, string][] = [
    [T.cmpCost, state ? state.dba.fee[lang] : T.cmpVaries, state ? `$${state.llc.fee}` + (state.llc.feePlus ? '+' : '') : T.cmpVaries],
    [T.cmpProtect, T.cmpNo, T.cmpYes],
    [T.cmpTaxes, T.cmpTaxesDba, T.cmpTaxesLlc],
    [T.cmpPaper, T.cmpLow, T.cmpMore],
  ];
  return (
    <View>
      <View style={s.cmpRow}>
        <Text style={[s.cmpCell, { flex: 1.1 }]} />
        <Text style={[s.cmpCell, s.cmpHead]}>{T.dbaShort}</Text>
        <Text style={[s.cmpCell, s.cmpHead]}>{T.llcShort}</Text>
      </View>
      {rows.map(([label, a, b]) => (
        <View key={label} style={[s.cmpRow, s.cmpLine]}>
          <Text style={[s.cmpCell, { flex: 1.1, fontWeight: '700' }]}>{label}</Text>
          <Text style={s.cmpCell}>{a}</Text>
          <Text style={s.cmpCell}>{b}</Text>
        </View>
      ))}
      <Muted style={{ marginTop: spacing.sm, fontSize: 13 }}>{T.cmpTip}</Muted>
    </View>
  );
}

function StepCard({
  n,
  step,
  done,
  doneLabel,
  markLabel,
  onToggle,
}: {
  n: number;
  step: BizStep;
  done: boolean;
  doneLabel: string;
  markLabel: string;
  onToggle: () => void;
}) {
  const [open, setOpen] = useState(n === 1);
  return (
    <Card style={done ? { ...s.step, borderColor: '#86EFAC', backgroundColor: '#F0FDF4' } : s.step}>
      <Pressable style={s.stepHead} onPress={() => setOpen((o) => !o)} accessibilityRole="button">
        <View style={[s.num, done && { backgroundColor: colors.success }]}>
          {done ? <Ionicons name="checkmark" size={18} color="#fff" /> : <Text style={s.numText}>{n}</Text>}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.stepTitle}>{step.title}</Text>
          {step.meta ? <Text style={s.stepMeta}>{step.meta}</Text> : null}
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.muted} />
      </Pressable>
      {open && (
        <View style={{ marginTop: spacing.sm }}>
          {step.body.map((p, i) => (
            <Text key={i} style={p.startsWith('• ') ? s.bullet : s.para}>
              {p}
            </Text>
          ))}
          {step.warning ? (
            <View style={s.warn}>
              <Ionicons name="alert-circle" size={18} color={colors.warning} />
              <Text style={s.warnText}>{step.warning}</Text>
            </View>
          ) : null}
          {step.links.map((l) => (
            <Pressable key={l.url} style={s.link} onPress={() => void Linking.openURL(l.url)} accessibilityRole="link">
              <Ionicons name="open-outline" size={18} color={colors.accent} />
              <Text style={s.linkText}>{l.label}</Text>
            </Pressable>
          ))}
          <Pressable style={[s.mark, done && { backgroundColor: colors.success }]} onPress={onToggle}>
            <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={done ? '#fff' : colors.success} />
            <Text style={[s.markText, done && { color: '#fff' }]}>{done ? doneLabel : markLabel}</Text>
          </Pressable>
        </View>
      )}
    </Card>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { color: '#fff', fontSize: 26, fontWeight: '800', marginTop: spacing.md },
  heroSub: { color: '#FFEDD5', fontSize: 15, lineHeight: 21, marginTop: spacing.xs },
  h: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cmpRow: { flexDirection: 'row', alignItems: 'center' },
  cmpLine: { borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 8 },
  cmpCell: { flex: 1, fontSize: 13, color: colors.text, paddingRight: 6 },
  cmpHead: { fontWeight: '800', color: colors.primary, fontSize: 14, paddingBottom: 6 },
  progressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progress: { color: colors.success, fontWeight: '800', marginTop: spacing.lg },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden', marginBottom: spacing.md },
  barFill: { height: 8, backgroundColor: colors.success },
  step: { marginBottom: spacing.sm },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  num: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontWeight: '800' },
  stepTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  stepMeta: { fontSize: 13, color: colors.primary, fontWeight: '700', marginTop: 2 },
  para: { fontSize: 15, lineHeight: 22, color: colors.text, marginBottom: spacing.sm },
  bullet: { fontSize: 15, lineHeight: 22, color: colors.text, marginBottom: 4, paddingLeft: spacing.sm },
  warn: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: '#FEF3C7',
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginVertical: spacing.sm,
  },
  warnText: { flex: 1, fontSize: 14, lineHeight: 20, color: '#78350F' },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  linkText: { color: colors.accent, fontWeight: '700', fontSize: 15, flex: 1 },
  mark: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.success,
    borderRadius: radius.md,
    paddingVertical: 10,
    marginTop: spacing.sm,
  },
  markText: { color: colors.success, fontWeight: '800', fontSize: 15 },
  mijale: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  disclaimer: { fontSize: 12, lineHeight: 18, marginTop: spacing.lg, textAlign: 'center' },
});
