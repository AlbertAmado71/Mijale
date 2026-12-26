import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, Field, H2, Muted, Screen, Segmented, TradePicker } from '../../components/ui';
import { MeasureProperty, type MeasuredLine } from '../../components/MeasureProperty';
import { PhotoEstimate } from '../../components/PhotoEstimate';
import { VoiceDraft } from '../../components/VoiceDraft';
import { useApp } from '../../context/AppContext';
import { ensureAiConsent } from '../../lib/aiConsent';
import { backend } from '../../lib/backend';
import { config } from '../../lib/config';
import { money, otherLang } from '../../lib/i18n';
import { quoteTotals } from '../../lib/quote';
import { colors, radius, spacing } from '../../lib/theme';
import { groupBySection, QUOTE_SECTIONS, tradeIcon, tradeLabel } from '../../lib/trades';
import type { Lang, LineItem, PhotoEstimate as PhotoEstimateResult, Quote, QuoteDraft, QuoteSection } from '../../lib/types';

const newItem = (section: QuoteSection = 'labor'): LineItem => ({
  id: Math.random().toString(36).slice(2),
  section,
  description: '',
  description_tr: '',
  qty: 1,
  unit_price: 0,
});

/** Source text that the current translation was produced from. */
const sourceKey = (title: string, notes: string, items: LineItem[]) =>
  JSON.stringify([title, notes, items.map((i) => i.description)]);

export default function QuoteEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, lang, profile, userId } = useApp();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [targetLang, setTargetLang] = useState<Lang>(otherLang(lang));
  const [trade, setTrade] = useState('general');
  const [title, setTitle] = useState('');
  const [titleTr, setTitleTr] = useState('');
  const [notes, setNotes] = useState('');
  const [notesTr, setNotesTr] = useState('');
  const [items, setItems] = useState<LineItem[]>([newItem()]);
  const [taxRate, setTaxRate] = useState('0');
  const [validDays, setValidDays] = useState('30');
  const [existing, setExisting] = useState<Quote | null>(null);
  const [translating, setTranslating] = useState(false);
  const [saving, setSaving] = useState(false);
  const translatedFrom = useRef<string | null>(null);

  const sourceLang: Lang = existing?.source_lang ?? lang;
  const needsTranslation = sourceLang !== targetLang;

  useEffect(() => {
    if (!id) return;
    void backend.getQuote(id).then((q) => {
      if (!q) return;
      setExisting(q);
      setCustomerName(q.customer_name);
      setCustomerEmail(q.customer_email);
      setCustomerPhone(q.customer_phone);
      setAddress(q.job_address);
      setTargetLang(q.target_lang);
      setTrade(q.trade || 'general');
      setTitle(q.title);
      setTitleTr(q.title_tr);
      setNotes(q.notes);
      setNotesTr(q.notes_tr);
      setItems(q.items.length ? q.items : [newItem()]);
      setTaxRate(String(q.tax_rate ?? 0));
      setValidDays(String(q.valid_days ?? 30));
      translatedFrom.current = sourceKey(q.title, q.notes, q.items);
    });
  }, [id]);

  const totals = useMemo(() => quoteTotals(items, Number(taxRate)), [items, taxRate]);
  const stale = needsTranslation && translatedFrom.current !== sourceKey(title, notes, items);

  const updateItem = (itemId: string, patch: Partial<LineItem>) =>
    setItems((xs) => xs.map((x) => (x.id === itemId ? { ...x, ...patch } : x)));

  /** Translate title, notes and every line item in one request. Returns the translated items. */
  const translate = async (tapped = false): Promise<{ title: string; notes: string; items: LineItem[] } | null> => {
    if (!needsTranslation) return { title, notes, items };
    // Without permission the backend uses the built-in word list (which the contractor can edit) and sends nothing to the AI.
    await ensureAiConsent(userId, t, tapped);
    setTranslating(true);
    try {
      const texts = [title, notes, ...items.map((i) => i.description)];
      const out = await backend.translate(texts, sourceLang, targetLang, 'quote');
      const [tTitle, tNotes, ...tItems] = out;
      const newItems = items.map((it, idx) => ({ ...it, description_tr: tItems[idx] ?? '' }));
      setTitleTr(tTitle);
      setNotesTr(tNotes);
      setItems(newItems);
      translatedFrom.current = sourceKey(title, notes, items);
      return { title: tTitle, notes: tNotes, items: newItems };
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === 'SUBSCRIPTION_REQUIRED') router.push('/paywall');
      else Alert.alert(t.error, msg);
      return null;
    } finally {
      setTranslating(false);
    }
  };

  /** Fill the form from a dictated quote (or a photo estimate). Asks first when the form already has work in it. */
  const applyDraft = (d: QuoteDraft, msgs = { title: t.voiceTitle, done: t.voiceDone, replace: t.voiceReplace }) => {
    const apply = () => {
      if (d.customer_name) setCustomerName(d.customer_name);
      if (d.customer_phone) setCustomerPhone(d.customer_phone);
      if (d.customer_email) setCustomerEmail(d.customer_email);
      if (d.job_address) setAddress(d.job_address);
      setTrade(d.trade || 'general');
      setTitle(d.title);
      setNotes(d.notes);
      if (d.tax_rate >= 0) setTaxRate(String(d.tax_rate));
      const newItems: LineItem[] = d.items.length
        ? d.items.map((i) => ({
            ...newItem(i.section),
            description: i.description,
            description_tr: needsTranslation ? i.description_tr : '',
            qty: i.qty || 1,
            unit_price: i.unit_price || 0,
          }))
        : [newItem()];
      setItems(newItems);
      if (needsTranslation) {
        setTitleTr(d.title_tr);
        setNotesTr(d.notes_tr);
        const complete =
          (!d.title || d.title_tr) && (!d.notes || d.notes_tr) && newItems.every((i) => !i.description || i.description_tr);
        translatedFrom.current = complete ? sourceKey(d.title, d.notes, newItems) : null;
      }
      const missing = d.items.some((i) => i.price_missing || !i.unit_price);
      const msg = missing ? `${msgs.done}\n\n${t.voiceMissingPrices}` : msgs.done;
      if (Platform.OS === 'web') globalThis.alert?.(msg);
      else Alert.alert('MiJale', msg);
    };
    const hasWork = title.trim() || items.some((i) => i.description.trim());
    if (!hasWork) return apply();
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(msgs.replace)) apply();
      return;
    }
    Alert.alert(msgs.title, msgs.replace, [
      { text: t.cancel, style: 'cancel' },
      { text: t.voiceReplaceOk, onPress: apply },
    ]);
  };

  /** Photo estimate → same as a dictated draft, keeping the customer details already entered. */
  const applyPhoto = (e: PhotoEstimateResult) =>
    applyDraft(
      {
        customer_name: '', customer_phone: '', customer_email: '', job_address: '', tax_rate: -1,
        trade: e.trade, title: e.title, title_tr: e.title_tr, notes: e.notes, notes_tr: e.notes_tr, items: e.items,
      },
      { title: t.photoTitle, done: t.photoDone, replace: t.photoReplace },
    );

  /** Satellite measurement → new lines at the end of the quote (price left for the contractor). */
  const addMeasured = (lines: MeasuredLine[], measuredAddress: string) => {
    if (!address.trim()) setAddress(measuredAddress);
    if (!title.trim() && lines[0]) setTrade((tr) => (tr === 'general' ? (lines.length > 1 ? 'roofing' : 'landscaping') : tr));
    setItems((xs) => [
      ...xs.filter((x) => x.description.trim()),
      ...lines.map((l) => ({ ...newItem(l.section), description: l.description, qty: l.qty })),
    ]);
  };

  const save = async () => {
    const filled = items.filter((i) => i.description.trim());
    if (!customerName.trim() || !title.trim() || filled.length === 0) {
      Alert.alert(t.error, t.required);
      return;
    }
    setSaving(true);
    try {
      let tr = { title: titleTr, notes: notesTr, items };
      if (stale) {
        const res = await translate();
        if (!res) return;
        tr = res;
      }
      const saved = await backend.saveQuote({
        id: existing?.id,
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim(),
        customer_phone: customerPhone.trim(),
        job_address: address.trim(),
        trade,
        title: title.trim(),
        title_tr: needsTranslation ? tr.title : '',
        notes: notes.trim(),
        notes_tr: needsTranslation ? tr.notes : '',
        items: tr.items
          .filter((i) => i.description.trim())
          .map((i) => ({ ...i, qty: Number(i.qty) || 0, unit_price: Number(i.unit_price) || 0 })),
        tax_rate: Number(taxRate) || 0,
        valid_days: Number(validDays) || 30,
        source_lang: sourceLang,
        target_lang: targetLang,
        status: existing?.status ?? 'draft',
      });
      router.replace(`/quote/${saved.id}`);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === 'SUBSCRIPTION_REQUIRED' || /row-level security/i.test(msg)) router.push('/paywall');
      else Alert.alert(t.error, msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <VoiceDraft from={sourceLang} to={targetLang} onDraft={(d) => applyDraft(d)} />
      <PhotoEstimate from={sourceLang} to={targetLang} trade={trade} location={[profile?.city, profile?.zip].filter(Boolean).join(' ')} onEstimate={applyPhoto} />
      {config.satelliteEnabled && <MeasureProperty address={address} trade={trade} onAdd={addMeasured} />}
      <View style={{ height: spacing.md }} />
      <H2>{t.customer}</H2>
      <Field label={`${t.customerName} *`} value={customerName} onChangeText={setCustomerName} />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Field
          label={t.customerPhone}
          value={customerPhone}
          onChangeText={setCustomerPhone}
          keyboardType="phone-pad"
          style={{ flex: 1 }}
        />
        <Field
          label={t.customerEmail}
          value={customerEmail}
          onChangeText={setCustomerEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          style={{ flex: 1 }}
        />
      </View>
      <Field label={t.jobAddress} value={address} onChangeText={setAddress} />
      <Text style={s.label}>{t.customerLanguage}</Text>
      <Segmented<Lang>
        value={targetLang}
        onChange={setTargetLang}
        options={[
          { value: 'en', label: 'English' },
          { value: 'es', label: 'Español' },
        ]}
      />

      <H2>{t.workTitle} *</H2>
      <Field value={title} onChangeText={setTitle} placeholder={t.workTitlePh} multiline />

      <H2>{t.jobType}</H2>
      <View style={s.tradeHead}>
        <View style={s.tradeBadge}>
          <MaterialCommunityIcons name={tradeIcon(trade)} size={26} color={colors.primary} />
        </View>
        <Text style={s.tradeName}>{tradeLabel(trade, lang)}</Text>
      </View>
      <TradePicker value={trade} onChange={(v) => setTrade(v ?? 'general')} />

      <H2>{t.lineItems} *</H2>
      {groupBySection(items).map((sec) => (
        <View key={sec.key} style={{ marginBottom: spacing.md }}>
          <View style={s.secHead}>
            <MaterialCommunityIcons name={sec.icon} size={20} color={colors.primary} />
            <Text style={s.secTitle}>{sec[lang]}</Text>
            <Text style={s.secTotal}>{money(quoteTotals(sec.items, 0).subtotal, lang)}</Text>
          </View>
          {sec.items.map((it, idx) => (
            <Card key={it.id} style={{ padding: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
                <TextInput
                  value={it.description}
                  onChangeText={(v) => updateItem(it.id, { description: v })}
                  placeholder={`${t.description} ${idx + 1}`}
                  placeholderTextColor={colors.muted}
                  multiline
                  style={[s.input, { flex: 1 }]}
                />
                {items.length > 1 && (
                  <Pressable onPress={() => setItems((xs) => xs.filter((x) => x.id !== it.id))} hitSlop={8}>
                    <Ionicons name="trash-outline" size={20} color={colors.danger} style={{ marginTop: 10 }} />
                  </Pressable>
                )}
              </View>
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, alignItems: 'center' }}>
                <Text style={s.small}>{t.qty}</Text>
                <TextInput
                  value={String(it.qty)}
                  onChangeText={(v) => updateItem(it.id, { qty: v.replace(/[^0-9.]/g, '') as unknown as number })}
                  keyboardType="decimal-pad"
                  style={[s.input, { width: 64 }]}
                />
                <Text style={s.small} numberOfLines={1}>
                  {t.unitPrice} $
                </Text>
                <TextInput
                  value={String(it.unit_price)}
                  onChangeText={(v) =>
                    updateItem(it.id, { unit_price: v.replace(/[^0-9.]/g, '') as unknown as number })
                  }
                  keyboardType="decimal-pad"
                  style={[s.input, { flex: 1, minWidth: 0 }]}
                />
              </View>
              <Text style={[s.small, { textAlign: 'right', marginTop: 6 }]}>
                {money((Number(it.qty) || 0) * (Number(it.unit_price) || 0), lang)}
              </Text>
            </Card>
          ))}
          <Pressable style={s.addLine} onPress={() => setItems((x) => [...x, newItem(sec.key)])} hitSlop={6}>
            <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
            <Text style={s.addLineText}>{t.addItem}</Text>
          </Pressable>
        </View>
      ))}
      <Text style={s.label}>{t.addSection}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.md }}>
        {QUOTE_SECTIONS.map((sec) => (
          <Chip
            key={sec.key}
            icon={sec.icon}
            label={sec[lang]}
            active={false}
            onPress={() => setItems((x) => [...x, newItem(sec.key)])}
          />
        ))}
      </View>

      <H2>{t.notes}</H2>
      <Field value={notes} onChangeText={setNotes} placeholder={t.notesPh} multiline />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Field label={t.taxRate} value={taxRate} onChangeText={setTaxRate} keyboardType="decimal-pad" style={{ flex: 1 }} />
        <Field label={t.validDays} value={validDays} onChangeText={setValidDays} keyboardType="number-pad" style={{ flex: 1 }} />
      </View>

      <Card>
        <Row label={t.subtotal} value={money(totals.subtotal, lang)} />
        <Row label={`${t.tax} (${Number(taxRate) || 0}%)`} value={money(totals.tax, lang)} />
        <Row label={t.total} value={money(totals.total, lang)} bold />
      </Card>

      {needsTranslation && (
        <Card style={{ borderColor: colors.accent, backgroundColor: '#F0FDFA' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm }}>
            <Ionicons name="language" size={20} color={colors.accent} />
            <Text style={[s.label, { marginLeft: 6, marginBottom: 0, flex: 1, color: colors.accent }]}>
              {t.translationPreview} ({targetLang.toUpperCase()})
            </Text>
            <Button
              title={translating ? t.translating : t.translateNow}
              onPress={() => void translate(true)}
              loading={translating}
              variant={stale ? 'primary' : 'secondary'}
              style={{ minHeight: 36, paddingVertical: 6 }}
            />
          </View>
          {titleTr || items.some((i) => i.description_tr) ? (
            <>
              <TextInput value={titleTr} onChangeText={setTitleTr} multiline style={[s.input, s.tr]} />
              {items.map((it) =>
                it.description.trim() ? (
                  <TextInput
                    key={it.id}
                    value={it.description_tr}
                    onChangeText={(v) => updateItem(it.id, { description_tr: v })}
                    multiline
                    style={[s.input, s.tr]}
                  />
                ) : null,
              )}
              {notes ? (
                <TextInput value={notesTr} onChangeText={setNotesTr} multiline style={[s.input, s.tr]} />
              ) : null}
            </>
          ) : (
            <Muted>{t.autoTranslated}</Muted>
          )}
        </Card>
      )}

      <Button title={t.saveQuote} onPress={save} loading={saving} icon="checkmark-circle" />
    </Screen>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
      <Text style={{ color: bold ? colors.text : colors.muted, fontWeight: bold ? '800' : '500', fontSize: bold ? 18 : 15 }}>
        {label}
      </Text>
      <Text style={{ color: colors.text, fontWeight: bold ? '800' : '600', fontSize: bold ? 18 : 15 }}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: colors.muted, marginBottom: 6 },
  small: { fontSize: 13, color: colors.muted },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    fontSize: 15,
    color: colors.text,
  },
  tr: { marginBottom: spacing.sm, backgroundColor: '#fff' },
  tradeHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  tradeName: { flex: 1, fontSize: 17, fontWeight: '800', color: colors.text },
  tradeBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 6,
    marginBottom: spacing.sm,
    borderBottomWidth: 2,
    borderColor: colors.primarySoft,
  },
  secTitle: { flex: 1, fontSize: 15, fontWeight: '800', color: colors.text },
  secTotal: { fontSize: 14, fontWeight: '700', color: colors.muted },
  addLine: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingVertical: 4 },
  addLineText: { color: colors.primary, fontWeight: '700' },
});
