// Contractor Plus: "Estimate from photos". The contractor takes 1-3 photos of the job (and can add a note);
// MiJale suggests materials, labor and prices as a starting quote to review.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { useSubscription } from '../context/SubscriptionContext';
import { ensureAiConsent } from '../lib/aiConsent';
import { backend } from '../lib/backend';
import { config } from '../lib/config';
import { money } from '../lib/i18n';
import { pickJobPhoto, type LogoSource } from '../lib/logo';
import { colors, radius, spacing } from '../lib/theme';
import type { Lang, PhotoEstimate as Estimate } from '../lib/types';
import { Button } from './ui';
import { PlusCard } from './PlusCard';

const MAX_PHOTOS = 3;

const notify = (msg: string) => (Platform.OS === 'web' ? globalThis.alert?.(msg) : Alert.alert('MiJale', msg));

export function PhotoEstimate({
  from,
  to,
  trade,
  location,
  onEstimate,
}: {
  from: Lang;
  to: Lang;
  trade: string;
  location: string;
  onEstimate: (e: Estimate) => void;
}) {
  const { t, lang, userId } = useApp();
  const { hasPlus } = useSubscription();
  const [open, setOpen] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<Estimate | null>(null);
  const [error, setError] = useState('');

  const start = async () => {
    if (!hasPlus) {
      router.push('/paywall?plan=plus');
      return;
    }
    if (!(await ensureAiConsent(userId, t, true))) return;
    setPhotos([]);
    setNote('');
    setResult(null);
    setError('');
    setOpen(true);
  };

  const add = async (source: LogoSource) => {
    try {
      const b64 = await pickJobPhoto(source);
      if (b64) setPhotos((p) => [...p, b64].slice(0, MAX_PHOTOS));
    } catch (e) {
      if ((e as Error).message === 'PERMISSION_DENIED') notify(t.photoPermission);
      else notify(t.photoFailed);
    }
  };

  const analyze = async () => {
    setWorking(true);
    setError('');
    try {
      const est = await backend.photoEstimate({ images: photos, note: note.trim(), trade, location, from, to });
      if (!est.usable || !est.items.length) setError(est.summary || t.photoUnusable);
      else setResult(est);
    } catch (e) {
      const m = (e as Error).message;
      if (m === 'PLUS_REQUIRED') {
        setOpen(false);
        router.push('/paywall?plan=plus');
        return;
      }
      setError(m === 'LIMIT' ? t.plusLimit : t.photoFailed);
    } finally {
      setWorking(false);
    }
  };

  const use = () => {
    if (!result) return;
    setOpen(false);
    onEstimate(result);
  };

  // Without Plus for sale, a locked card would lead to a paywall that can't unlock it.
  if (!hasPlus && !config.plusPlansEnabled) return null;

  return (
    <>
      <PlusCard icon="camera" title={t.photoTitle} sub={t.photoSub} onPress={() => void start()} />
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)} transparent={Platform.OS === 'web'}>
        <View style={s.sheet}>
          <View style={s.head}>
            <Text style={s.headTitle}>{result ? t.photoResult : t.photoTitle}</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityLabel={t.cancel}>
              <Ionicons name="close" size={26} color={colors.muted} />
            </Pressable>
          </View>

          {!result ? (
            <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }} keyboardShouldPersistTaps="handled">
              <Text style={s.hint}>{t.photoHint}</Text>
              <View style={s.thumbs}>
                {photos.map((p, i) => (
                  <View key={i} style={s.thumbWrap}>
                    <Image source={{ uri: `data:image/jpeg;base64,${p}` }} style={s.thumb} />
                    {!working && (
                      <Pressable style={s.remove} onPress={() => setPhotos((x) => x.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel={t.deleteQuote}>
                        <Ionicons name="close" size={16} color="#fff" />
                      </Pressable>
                    )}
                  </View>
                ))}
                {photos.length < MAX_PHOTOS && !working && (
                  <>
                    <Pressable style={s.addBox} onPress={() => void add('camera')} accessibilityRole="button">
                      <Ionicons name="camera" size={30} color={colors.primary} />
                      <Text style={s.addText}>{t.photoTake}</Text>
                    </Pressable>
                    <Pressable style={s.addBox} onPress={() => void add('library')} accessibilityRole="button">
                      <Ionicons name="images" size={28} color={colors.primary} />
                      <Text style={s.addText}>{t.photoPick}</Text>
                    </Pressable>
                  </>
                )}
              </View>
              <Text style={s.label}>{t.photoNoteLabel}</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                multiline
                editable={!working}
                placeholder={t.photoNotePlaceholder}
                placeholderTextColor={colors.muted}
                style={s.note}
              />
              {error ? <Text style={s.error}>{error}</Text> : null}
              {working ? (
                <View style={s.working}>
                  <ActivityIndicator color={colors.primary} />
                  <Text style={s.workingText}>{t.photoWorking}</Text>
                </View>
              ) : (
                <Button title={t.photoAnalyze} icon="sparkles" onPress={() => void analyze()} disabled={!photos.length} />
              )}
            </ScrollView>
          ) : (
            <>
              <ScrollView contentContainerStyle={{ paddingBottom: spacing.lg }}>
                <Text style={s.resTitle}>{result.title}</Text>
                <Text style={s.summary}>{result.summary}</Text>
                <View style={s.range}>
                  <Ionicons name="cash-outline" size={20} color={colors.success} />
                  <Text style={s.rangeText}>{t.photoRange(money(result.total_low, lang), money(result.total_high, lang))}</Text>
                </View>
                <Text style={[s.conf, result.confidence === 'low' && { color: colors.warning }]}>
                  {t.photoConfidence[result.confidence]}
                </Text>
                {result.assumptions.length > 0 && (
                  <View style={s.box}>
                    <Text style={s.boxTitle}>{t.photoAssumed}</Text>
                    {result.assumptions.map((a) => (
                      <Text key={a} style={s.bullet}>• {a}</Text>
                    ))}
                  </View>
                )}
                <View style={s.box}>
                  {result.items.map((i, k) => (
                    <View key={k} style={s.line}>
                      <Text style={s.lineDesc}>{i.description}</Text>
                      <Text style={s.lineAmt}>
                        {i.qty} × {money(i.unit_price, lang)}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text style={s.disclaimer}>{t.photoDisclaimer}</Text>
              </ScrollView>
              <Button title={t.photoUse} icon="checkmark-circle" onPress={use} />
            </>
          )}
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg, paddingTop: spacing.xl },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  headTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  hint: { fontSize: 14, color: colors.muted, marginBottom: spacing.md, lineHeight: 20 },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  thumbWrap: { width: 104, height: 104 },
  thumb: { width: 104, height: 104, borderRadius: radius.md, backgroundColor: colors.border },
  remove: {
    position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center',
  },
  addBox: {
    width: 104, height: 104, borderRadius: radius.md, borderWidth: 2, borderStyle: 'dashed', borderColor: '#FDBA74',
    backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', padding: 6,
  },
  addText: { fontSize: 12, fontWeight: '700', color: colors.primaryDark, textAlign: 'center', marginTop: 4 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  note: {
    minHeight: 80, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    padding: spacing.md, fontSize: 16, color: colors.text, textAlignVertical: 'top', marginBottom: spacing.md,
  },
  error: { fontSize: 14, color: colors.danger, fontWeight: '600', marginBottom: spacing.md },
  working: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.md },
  workingText: { fontSize: 16, fontWeight: '700', color: colors.primary },
  resTitle: { fontSize: 19, fontWeight: '800', color: colors.text },
  summary: { fontSize: 15, color: colors.text, marginTop: spacing.xs, lineHeight: 21 },
  range: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  rangeText: { fontSize: 16, fontWeight: '800', color: colors.success, flex: 1 },
  conf: { fontSize: 13, color: colors.muted, marginTop: 4, fontWeight: '600' },
  box: {
    backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    padding: spacing.md, marginTop: spacing.md,
  },
  boxTitle: { fontSize: 14, fontWeight: '800', color: colors.text, marginBottom: 4 },
  bullet: { fontSize: 14, color: colors.text, lineHeight: 21 },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm, paddingVertical: 5 },
  lineDesc: { fontSize: 14, color: colors.text, flex: 1 },
  lineAmt: { fontSize: 14, color: colors.muted, fontWeight: '600' },
  disclaimer: { fontSize: 12, color: colors.muted, marginTop: spacing.md, fontStyle: 'italic' },
});
