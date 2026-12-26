// "Dictate your quote": records the contractor speaking, shows the live transcript (editable),
// and asks the server to turn it into a quote draft.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { ensureAiConsent } from '../lib/aiConsent';
import { backend } from '../lib/backend';
import { colors, radius, spacing } from '../lib/theme';
import type { Lang, QuoteDraft } from '../lib/types';
import { Button } from './ui';

type Phase = 'listening' | 'review' | 'working';

/** Words recognition tends to miss in contractor speech. */
const CONTEXT_WORDS = ['MiJale', 'tablaroca', 'drywall', 'shingle', 'andamio', 'anticipo', 'galones', 'mano de obra', 'resanar', 'yarda', 'pies cuadrados'];
/** Restart the recognizer when it stops by itself (iOS ends long sessions), up to this many times. */
const MAX_RESTARTS = 10;

export function VoiceDraft({ from, to, onDraft }: { from: Lang; to: Lang; onDraft: (d: QuoteDraft) => void }) {
  const { t, userId } = useApp();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('listening');
  const [finals, setFinals] = useState('');
  const [interim, setInterim] = useState('');
  const [text, setText] = useState('');
  const [notice, setNotice] = useState('');
  const wantListening = useRef(false);
  const restarts = useRef(0);

  const startRecognizer = () =>
    ExpoSpeechRecognitionModule.start({
      lang: from === 'es' ? 'es-US' : 'en-US',
      interimResults: true,
      continuous: true,
      addsPunctuation: true,
      contextualStrings: CONTEXT_WORDS,
      iosTaskHint: 'dictation',
    });

  const stopListening = (combined?: string) => {
    wantListening.current = false;
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      // not running
    }
    setText((combined ?? `${finals} ${interim}`).trim());
    setInterim('');
    setPhase('review');
  };

  useSpeechRecognitionEvent('result', (e) => {
    const said = e.results[0]?.transcript ?? '';
    if (e.isFinal) {
      setFinals((f) => `${f} ${said}`.trim());
      setInterim('');
    } else setInterim(said);
  });
  useSpeechRecognitionEvent('end', () => {
    if (wantListening.current && restarts.current < MAX_RESTARTS) {
      restarts.current += 1;
      startRecognizer();
    } else if (wantListening.current) stopListening();
  });
  useSpeechRecognitionEvent('error', (e) => {
    if (e.error === 'no-speech' || e.error === 'aborted') return; // 'end' follows and restarts if needed
    wantListening.current = false;
    setNotice(e.error === 'not-allowed' ? t.voiceDenied : t.voiceUnavailable);
    setText(`${finals} ${interim}`.trim());
    setPhase('review');
  });

  const begin = async () => {
    if (!(await ensureAiConsent(userId, t, true))) return;
    setFinals('');
    setInterim('');
    setText('');
    setNotice('');
    restarts.current = 0;
    setOpen(true);
    const available = (() => {
      try {
        return ExpoSpeechRecognitionModule.isRecognitionAvailable();
      } catch {
        return false;
      }
    })();
    if (!available) {
      setNotice(t.voiceUnavailable);
      setPhase('review');
      return;
    }
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      setNotice(t.voiceDenied);
      setPhase('review');
      return;
    }
    wantListening.current = true;
    setPhase('listening');
    startRecognizer();
  };

  const close = () => {
    if (wantListening.current) {
      wantListening.current = false;
      try {
        ExpoSpeechRecognitionModule.abort();
      } catch {
        // not running
      }
    }
    setOpen(false);
  };

  const prepare = async () => {
    if (!text.trim()) return;
    setPhase('working');
    setNotice('');
    try {
      const d = await backend.draftQuote(text.trim(), from, to);
      setOpen(false);
      onDraft(d);
    } catch (e) {
      if ((e as Error).message === 'SUBSCRIPTION_REQUIRED') {
        setOpen(false);
        router.push('/paywall');
        return;
      }
      setNotice(t.voiceFailed);
      setPhase('review');
    }
  };

  const live = `${finals} ${interim}`.trim();

  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => void begin()} style={({ pressed }) => [s.cta, pressed && { opacity: 0.9 }]}>
        <View style={s.micBig}>
          <Ionicons name="mic" size={28} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.ctaTitle}>{t.voiceTitle}</Text>
          <Text style={s.ctaSub}>{t.voiceSub}</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color={colors.primary} />
      </Pressable>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={close} transparent={Platform.OS === 'web'}>
        <View style={s.sheet}>
          <View style={s.head}>
            <Text style={s.headTitle}>{t.voiceTitle}</Text>
            <Pressable onPress={close} hitSlop={10} accessibilityLabel={t.cancel}>
              <Ionicons name="close" size={26} color={colors.muted} />
            </Pressable>
          </View>

          {phase === 'listening' && (
            <>
              <View style={s.center}>
                <View style={s.pulse}>
                  <View style={s.micHuge}>
                    <Ionicons name="mic" size={46} color="#fff" />
                  </View>
                </View>
                <Text style={s.listening}>{t.voiceListening}</Text>
              </View>
              <View style={s.transcriptBox}>
                {live ? <Text style={s.transcript}>{live}</Text> : <Text style={s.example}>{t.voiceExample}</Text>}
              </View>
              <Button title={t.voiceStop} icon="stop-circle" onPress={() => stopListening()} />
            </>
          )}

          {phase !== 'listening' && (
            <>
              {notice ? <Text style={s.notice}>{notice}</Text> : <Text style={s.hint}>{t.voiceEditHint}</Text>}
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                editable={phase === 'review'}
                placeholder={t.voicePlaceholder}
                placeholderTextColor={colors.muted}
                style={s.editor}
              />
              {phase === 'working' ? (
                <View style={s.working}>
                  <ActivityIndicator color={colors.primary} />
                  <Text style={s.workingText}>{t.voicePreparing}</Text>
                </View>
              ) : (
                <>
                  <Button title={t.voicePrepare} icon="sparkles" onPress={() => void prepare()} disabled={!text.trim()} />
                  {notice !== t.voiceUnavailable && notice !== t.voiceDenied && (
                    <Button title={t.voiceAgain} icon="mic" variant="secondary" onPress={() => void begin()} style={{ marginTop: spacing.sm }} />
                  )}
                </>
              )}
            </>
          )}
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#FDBA74',
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  micBig: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  ctaSub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  sheet: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg, paddingTop: spacing.xl },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  headTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  center: { alignItems: 'center', marginVertical: spacing.lg },
  pulse: { width: 132, height: 132, borderRadius: 66, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  micHuge: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  listening: { marginTop: spacing.md, fontSize: 18, fontWeight: '700', color: colors.primary },
  transcriptBox: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  transcript: { fontSize: 18, lineHeight: 26, color: colors.text },
  example: { fontSize: 15, lineHeight: 22, color: colors.muted, fontStyle: 'italic' },
  hint: { fontSize: 14, color: colors.muted, marginBottom: spacing.sm },
  notice: { fontSize: 14, color: colors.primaryDark, fontWeight: '600', marginBottom: spacing.sm },
  editor: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    fontSize: 17,
    lineHeight: 24,
    color: colors.text,
    textAlignVertical: 'top',
    marginBottom: spacing.md,
  },
  working: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.md },
  workingText: { fontSize: 16, fontWeight: '700', color: colors.primary },
});
