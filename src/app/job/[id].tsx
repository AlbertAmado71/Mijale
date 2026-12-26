import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Text, View } from 'react-native';
import { localized } from '../../components/JobCard';
import { SafetyLinks, useSafetyActions } from '../../components/Safety';
import { Button, Card, Field, H2, Muted, Screen } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { useSubscription } from '../../context/SubscriptionContext';
import { ensureAiConsent } from '../../lib/aiConsent';
import { backend } from '../../lib/backend';
import { money, otherLang } from '../../lib/i18n';
import { colors, spacing } from '../../lib/theme';
import { tradeIcon, tradeLabel } from '../../lib/trades';
import type { Application, Job } from '../../lib/types';

export default function JobDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, userId, profile } = useApp();
  const { hasAccess } = useSubscription();
  const [job, setJob] = useState<Job | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [apps, setApps] = useState<Application[]>([]);
  const [applied, setApplied] = useState(false);
  const [message, setMessage] = useState('');
  const [showOriginal, setShowOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const safety = useSafetyActions();

  const isOwner = !!job && job.owner_id === userId;

  const load = useCallback(async () => {
    const j = await backend.getJob(id);
    setJob(j);
    setLoaded(true);
    if (!j) return;
    setPhone(await backend.getJobContact(id));
    if (j.owner_id === userId) setApps(await backend.listApplications(id));
    else setApplied(await backend.hasApplied(id));
  }, [id, userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!job) {
    if (!loaded) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;
    return (
      <Screen>
        <Muted style={{ textAlign: 'center', marginTop: 40 }}>{t.jobUnavailable}</Muted>
      </Screen>
    );
  }

  const loc = localized(job, lang);
  const title = showOriginal ? job.title : loc.title;
  const description = showOriginal ? job.description : loc.description;
  const payLabel = { hour: t.per_hour, day: t.per_day, job: t.per_job }[job.pay_type];

  const apply = async () => {
    if (!hasAccess) {
      router.push('/paywall');
      return;
    }
    setBusy(true);
    try {
      const msg = message.trim();
      // Translate the worker's message into the language the job was posted in.
      if (msg && lang !== job.source_lang) await ensureAiConsent(userId, t);
      const [msgTr] = msg && lang !== job.source_lang
        ? await backend.translate([msg], lang, job.source_lang, 'message')
        : [''];
      await backend.applyToJob({
        job_id: job.id,
        worker_name: profile?.full_name ?? '',
        worker_phone: profile?.phone ?? '',
        message: msg,
        message_tr: msgTr,
        source_lang: lang,
      });
      setApplied(true);
      Alert.alert(t.applied);
    } catch (e) {
      const m = (e as Error).message;
      if (m === 'SUBSCRIPTION_REQUIRED' || /row-level security/i.test(m)) router.push('/paywall');
      else Alert.alert(t.error, m);
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async () => {
    setJob(await backend.saveJob({ id: job.id, status: job.status === 'open' ? 'closed' : 'open' }));
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: tradeLabel(job.trade, lang) }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialCommunityIcons name={tradeIcon(job.trade)} size={24} color={colors.primary} />
        </View>
        <Text style={{ color: colors.primary, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {tradeLabel(job.trade, lang)}
        </Text>
      </View>
      <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{title}</Text>
      <Muted style={{ marginTop: 4 }}>
        {t.postedBy} {job.owner_name}
      </Muted>
      {job.status === 'closed' && <Text style={{ color: colors.danger, fontWeight: '700', marginTop: 4 }}>{t.closed}</Text>}

      <Card style={{ marginTop: spacing.lg }}>
        <Info icon="cash-outline" text={job.pay_rate > 0 ? `${money(job.pay_rate, lang)} ${payLabel}` : '—'} />
        <Info icon="location-outline" text={`${job.city}${job.state ? `, ${job.state}` : ''} ${job.zip}`} />
        {job.start_date ? <Info icon="calendar-outline" text={`${t.startDate}: ${job.start_date}`} /> : null}
      </Card>

      <H2>{t.jobDescription}</H2>
      <Text style={{ fontSize: 16, lineHeight: 24, color: colors.text }}>{description}</Text>
      {loc.translated && (
        <Text onPress={() => setShowOriginal((v) => !v)} style={{ color: colors.accent, marginTop: spacing.sm, fontWeight: '600' }}>
          <Ionicons name="language" size={14} /> {showOriginal ? t.showTranslation : t.showOriginal}
        </Text>
      )}

      {isOwner ? (
        <>
          <H2>
            {t.applicants} ({apps.length})
          </H2>
          {apps.length === 0 && <Muted>{t.noApplicants}</Muted>}
          {apps.map((a) => {
            const text = a.source_lang === lang ? a.message : a.message_tr || a.message;
            return (
              <Card key={a.id}>
                <Text style={{ fontWeight: '700', fontSize: 16, color: colors.text }}>{a.worker_name}</Text>
                {text ? <Text style={{ marginTop: 4, color: colors.text }}>{text}</Text> : null}
                {a.source_lang !== lang && a.message ? (
                  <Muted style={{ fontStyle: 'italic', marginTop: 4, fontSize: 12 }}>{a.message}</Muted>
                ) : null}
                {a.worker_phone ? (
                  <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
                    <Button title={t.call} icon="call" variant="secondary" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${a.worker_phone}`)} />
                    <Button title={t.text} icon="chatbubble" variant="secondary" style={{ flex: 1 }} onPress={() => Linking.openURL(`sms:${a.worker_phone}`)} />
                  </View>
                ) : null}
                <SafetyLinks
                  onReport={() => safety.report({ application_id: a.id, reported_user_id: a.worker_id })}
                  onBlock={() => safety.block(a.worker_id, a.worker_name, () => void load())}
                />
              </Card>
            );
          })}
          <Button
            title={job.status === 'open' ? t.closeJob : t.reopenJob}
            variant={job.status === 'open' ? 'danger' : 'secondary'}
            onPress={() => void toggleStatus()}
            style={{ marginTop: spacing.lg }}
          />
        </>
      ) : (
        <>
          <H2>{t.contactPhone}</H2>
          {phone ? (
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button title={t.call} icon="call" variant="secondary" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${phone}`)} />
              <Button title={t.text} icon="chatbubble" variant="secondary" style={{ flex: 1 }} onPress={() => Linking.openURL(`sms:${phone}`)} />
            </View>
          ) : (
            <Button title={`🔒 ${t.subscribe}`} variant="secondary" onPress={() => router.push('/paywall')} />
          )}

          {job.status === 'open' && profile?.role === 'worker' && (
            <>
              <H2>{t.apply}</H2>
              {applied ? (
                <Card style={{ backgroundColor: colors.accentSoft, borderWidth: 0 }}>
                  <Text style={{ color: colors.accent, fontWeight: '700' }}>✓ {t.applied}</Text>
                </Card>
              ) : (
                <>
                  <Field value={message} onChangeText={setMessage} placeholder={t.applyMessagePh} multiline />
                  {lang !== job.source_lang && (
                    <Muted style={{ marginBottom: spacing.md }}>
                      <Ionicons name="language" size={12} /> {t.autoTranslated} → {otherLang(lang).toUpperCase()}
                    </Muted>
                  )}
                  <Button title={t.sendApplication} icon="send" onPress={apply} loading={busy} />
                </>
              )}
            </>
          )}

          <SafetyLinks
            onReport={() => safety.report({ job_id: job.id, reported_user_id: job.owner_id }, () => router.back())}
            onBlock={() => safety.block(job.owner_id, job.owner_name, () => router.back())}
          />
        </>
      )}
      {safety.sheet}
    </Screen>
  );
}

function Info({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={{ fontSize: 15, color: colors.text }}>{text}</Text>
    </View>
  );
}
