import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import * as SMS from 'expo-sms';
import { ActivityIndicator, Alert, Linking, Share, Text, View } from 'react-native';
import { Button, Card, H2, Muted, Screen } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { backend } from '../../lib/backend';
import { money } from '../../lib/i18n';
import { quoteLink, quoteTextMessage, quoteTotals, shareQuotePdf } from '../../lib/quote';
import { colors, quoteStatusColor, radius, spacing } from '../../lib/theme';
import { groupBySection, tradeIcon, tradeLabel } from '../../lib/trades';
import type { Quote, QuoteStatus } from '../../lib/types';

export default function QuoteDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, profile } = useApp();
  const [texting, setTexting] = useState(false);
  const [q, setQ] = useState<Quote | null>(null);
  const [sharing, setSharing] = useState<null | 'customer' | 'bilingual'>(null);

  useFocusEffect(
    useCallback(() => {
      void backend.getQuote(id).then(setQ);
    }, [id]),
  );

  if (!q) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;

  const tr = q.source_lang !== q.target_lang;
  const { subtotal, tax, total } = quoteTotals(q.items, q.tax_rate);

  const setStatus = async (status: QuoteStatus) => setQ(await backend.saveQuote({ id: q.id, status }));

  const share = async (bilingual: boolean) => {
    setSharing(bilingual ? 'bilingual' : 'customer');
    try {
      const logo = await backend.getLogo().catch(() => null);
      await shareQuotePdf(q, profile, bilingual, logo);
      if (q.status === 'draft') await setStatus('sent');
    } catch (e) {
      Alert.alert(t.error, (e as Error).message);
    } finally {
      setSharing(null);
    }
  };

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });

  const markSentIfDraft = async () => {
    if (q.status === 'draft') await setStatus('sent');
  };

  const sendText = async () => {
    if (!quoteLink(q)) return Alert.alert(t.error, t.noShareLink);
    setTexting(true);
    try {
      if (!(await SMS.isAvailableAsync())) return Alert.alert(t.error, t.smsUnavailable);
      const to = q.customer_phone ? [q.customer_phone] : [];
      const { result } = await SMS.sendSMSAsync(to, quoteTextMessage(q, profile));
      if (result !== 'cancelled') await markSentIfDraft();
    } catch (e) {
      Alert.alert(t.error, (e as Error).message);
    } finally {
      setTexting(false);
    }
  };

  const shareLink = async () => {
    if (!quoteLink(q)) return Alert.alert(t.error, t.noShareLink);
    try {
      const res = await Share.share({ message: quoteTextMessage(q, profile) });
      if (res.action !== Share.dismissedAction) await markSentIfDraft();
    } catch (e) {
      Alert.alert(t.error, (e as Error).message);
    }
  };

  const remove = () =>
    Alert.alert(t.deleteQuote, t.confirmDelete, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.deleteQuote,
        style: 'destructive',
        onPress: async () => {
          await backend.deleteQuote(q.id);
          router.back();
        },
      },
    ]);

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: `#${q.quote_number}`,
          headerRight: () => (
            <Ionicons
              name="create-outline"
              size={24}
              color={colors.primary}
              accessibilityLabel="Edit"
              onPress={() => router.push({ pathname: '/quote/new', params: { id: q.id } })}
              style={{ paddingHorizontal: spacing.sm }}
            />
          ),
        }}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialCommunityIcons name={tradeIcon(q.trade)} size={30} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary, textTransform: 'uppercase' }}>
            {tradeLabel(q.trade || 'general', lang)}
          </Text>
          <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{q.customer_name}</Text>
          {q.job_address ? <Muted>{q.job_address}</Muted> : null}
        </View>
        <View
          style={{
            backgroundColor: quoteStatusColor[q.status],
            borderRadius: radius.pill,
            paddingHorizontal: 10,
            paddingVertical: 4,
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '700' }}>{t[`status_${q.status}`]}</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
        {q.customer_phone ? (
          <Button
            title={t.call}
            icon="call"
            variant="secondary"
            onPress={() => Linking.openURL(`tel:${q.customer_phone}`)}
            style={{ flex: 1 }}
          />
        ) : null}
        {q.customer_email ? (
          <Button
            title="Email"
            icon="mail"
            variant="secondary"
            onPress={() => Linking.openURL(`mailto:${q.customer_email}`)}
            style={{ flex: 1 }}
          />
        ) : null}
      </View>

      {q.responded_at && (q.status === 'accepted' || q.status === 'declined') ? (
        <Card
          style={{
            marginTop: spacing.md,
            backgroundColor: q.status === 'accepted' ? '#F0FDF4' : colors.card,
            borderColor: q.status === 'accepted' ? '#86EFAC' : colors.border,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Ionicons
              name={q.status === 'accepted' ? 'checkmark-circle' : 'close-circle'}
              size={26}
              color={q.status === 'accepted' ? '#15803D' : colors.muted}
            />
            <Text style={{ flex: 1, fontWeight: '700', color: colors.text }}>
              {q.status === 'accepted'
                ? t.customerApproved(q.response_name ?? '', fmtDate(q.responded_at))
                : t.customerDeclined(q.response_name ?? '', fmtDate(q.responded_at))}
            </Text>
          </View>
          {q.response_note ? (
            <View style={{ marginTop: spacing.sm }}>
              <Muted style={{ fontSize: 12 }}>{t.customerNote}</Muted>
              <Text style={{ color: colors.text, marginTop: 2 }}>{q.response_note}</Text>
            </View>
          ) : null}
        </Card>
      ) : q.status === 'sent' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md }}>
          <Ionicons name={q.viewed_at ? 'eye' : 'eye-off-outline'} size={16} color={colors.muted} />
          <Muted>{q.viewed_at ? t.customerViewed(fmtDate(q.viewed_at)) : t.notOpenedYet}</Muted>
        </View>
      ) : null}

      <H2>{t.workTitle}</H2>
      <Card>
        {tr && <Text style={{ fontSize: 12, fontWeight: '700', color: colors.accent }}>{q.target_lang.toUpperCase()}</Text>}
        <Text style={{ fontSize: 16, color: colors.text }}>{tr ? q.title_tr : q.title}</Text>
        {tr && <Muted style={{ marginTop: 6, fontStyle: 'italic' }}>{q.title}</Muted>}
      </Card>

      <H2>{t.lineItems}</H2>
      <Card>
        {groupBySection(q.items).map((sec) => (
          <View key={sec.key} style={{ marginBottom: spacing.sm }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingVertical: 6,
                borderBottomWidth: 2,
                borderColor: colors.primarySoft,
              }}
            >
              <MaterialCommunityIcons name={sec.icon} size={18} color={colors.primary} />
              <Text style={{ flex: 1, fontWeight: '800', color: colors.text }}>{sec[lang]}</Text>
              <Text style={{ fontWeight: '700', color: colors.muted }}>
                {money(quoteTotals(sec.items, 0).subtotal, lang)}
              </Text>
            </View>
            {sec.items.map((i) => (
              <View
                key={i.id}
                style={{ flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.border }}
              >
                <View style={{ flex: 1, paddingRight: spacing.sm }}>
                  <Text style={{ color: colors.text }}>{tr ? i.description_tr || i.description : i.description}</Text>
                  {tr && <Muted style={{ fontStyle: 'italic', fontSize: 12 }}>{i.description}</Muted>}
                  <Muted style={{ fontSize: 12 }}>
                    {i.qty} × {money(i.unit_price, lang)}
                  </Muted>
                </View>
                <Text style={{ fontWeight: '700', color: colors.text }}>{money(i.qty * i.unit_price, lang)}</Text>
              </View>
            ))}
          </View>
        ))}
        <View style={{ marginTop: spacing.sm }}>
          <Line label={t.subtotal} value={money(subtotal, lang)} />
          <Line label={`${t.tax} (${q.tax_rate}%)`} value={money(tax, lang)} />
          <Line label={t.total} value={money(total, lang)} bold />
        </View>
      </Card>

      {q.notes ? (
        <>
          <H2>{t.notes}</H2>
          <Card>
            <Text style={{ color: colors.text }}>{tr ? q.notes_tr : q.notes}</Text>
            {tr && <Muted style={{ marginTop: 6, fontStyle: 'italic' }}>{q.notes}</Muted>}
          </Card>
        </>
      ) : null}

      <Button
        title={t.sendText}
        icon="chatbubble-ellipses"
        onPress={() => void sendText()}
        loading={texting}
        style={{ marginTop: spacing.md }}
      />
      <Button
        title={t.shareLink}
        icon="link"
        variant="secondary"
        onPress={() => void shareLink()}
        style={{ marginTop: spacing.sm }}
      />
      <Button
        title={`${t.shareQuote} · ${t.customerPdf}`}
        icon="share-outline"
        variant="secondary"
        onPress={() => void share(false)}
        loading={sharing === 'customer'}
        style={{ marginTop: spacing.sm }}
      />
      {tr && (
        <Button
          title={t.bilingualPdf}
          icon="language"
          variant="secondary"
          onPress={() => void share(true)}
          loading={sharing === 'bilingual'}
          style={{ marginTop: spacing.sm }}
        />
      )}

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
        {q.status === 'draft' && (
          <Button title={t.markSent} variant="secondary" onPress={() => void setStatus('sent')} style={{ flex: 1 }} />
        )}
        {q.status !== 'accepted' && (
          <Button title={t.markAccepted} variant="secondary" onPress={() => void setStatus('accepted')} style={{ flex: 1 }} />
        )}
        {q.status !== 'declined' && (
          <Button title={t.markDeclined} variant="secondary" onPress={() => void setStatus('declined')} style={{ flex: 1 }} />
        )}
      </View>
      <Button title={t.deleteQuote} variant="ghost" onPress={remove} style={{ marginTop: spacing.lg }} />
    </Screen>
  );
}

function Line({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 }}>
      <Text style={{ color: bold ? colors.text : colors.muted, fontWeight: bold ? '800' : '500', fontSize: bold ? 17 : 14 }}>
        {label}
      </Text>
      <Text style={{ color: colors.text, fontWeight: bold ? '800' : '600', fontSize: bold ? 17 : 14 }}>{value}</Text>
    </View>
  );
}
