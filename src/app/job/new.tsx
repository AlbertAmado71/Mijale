import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button, Field, H2, Screen, Segmented, TradePicker } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { ensureAiConsent } from '../../lib/aiConsent';
import { backend } from '../../lib/backend';
import { otherLang } from '../../lib/i18n';
import { currentPlace, geocode } from '../../lib/geo';
import { colors, spacing } from '../../lib/theme';
import type { PayType } from '../../lib/types';

export default function NewJob() {
  const { t, lang, profile, userId } = useApp();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [trade, setTrade] = useState<string | null>(profile?.trades?.[0] ?? null);
  const [payRate, setPayRate] = useState('');
  const [payType, setPayType] = useState<PayType>('hour');
  const [city, setCity] = useState(profile?.city ?? '');
  const [state, setState] = useState('');
  const [zip, setZip] = useState(profile?.zip ?? '');
  const [startDate, setStartDate] = useState('');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false);

  const fillFromLocation = async () => {
    const p = await currentPlace();
    if (!p) {
      Alert.alert(t.error, t.locationDenied);
      return;
    }
    setCoords({ lat: p.lat, lng: p.lng });
    if (p.city) setCity(p.city);
    if (p.state) setState(p.state);
    if (p.zip) setZip(p.zip);
  };

  const publish = async () => {
    if (!title.trim() || !description.trim() || !trade || !city.trim() || !phone.trim()) {
      Alert.alert(t.error, t.required);
      return;
    }
    setBusy(true);
    try {
      // Translate into the other language so every worker can read it (word list only without AI permission).
      await ensureAiConsent(userId, t);
      const [titleTr, descTr] = await backend.translate(
        [title.trim(), description.trim()],
        lang,
        otherLang(lang),
        'job',
      );
      const place = coords ?? (await geocode([city, state, zip].filter(Boolean).join(', ')));
      const job = await backend.saveJob({
        title: title.trim(),
        title_tr: titleTr,
        description: description.trim(),
        description_tr: descTr,
        source_lang: lang,
        trade,
        pay_rate: Number(payRate) || 0,
        pay_type: payType,
        city: city.trim(),
        state: state.trim().toUpperCase(),
        zip: zip.trim(),
        lat: place?.lat ?? null,
        lng: place?.lng ?? null,
        start_date: startDate.trim(),
        contact_phone: phone.trim(),
        owner_name: profile?.business_name || profile?.full_name || '',
        status: 'open',
      });
      router.replace(`/job/${job.id}`);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === 'SUBSCRIPTION_REQUIRED' || /row-level security/i.test(msg)) router.push('/paywall');
      else Alert.alert(t.error, msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Field label={`${t.jobTitle} *`} value={title} onChangeText={setTitle} placeholder={t.jobTitlePh} />
      <Field
        label={`${t.jobDescription} *`}
        value={description}
        onChangeText={setDescription}
        placeholder={t.jobDescriptionPh}
        multiline
      />
      <Text style={{ fontWeight: '600', color: colors.muted, marginBottom: 6 }}>{t.trade} *</Text>
      <TradePicker value={trade} onChange={setTrade} />

      <H2>{t.pay}</H2>
      <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
        <Field value={payRate} onChangeText={setPayRate} keyboardType="decimal-pad" placeholder="$" style={{ width: 100 }} />
        <View style={{ flex: 1 }}>
          <Segmented<PayType>
            value={payType}
            onChange={setPayType}
            options={[
              { value: 'hour', label: t.per_hour },
              { value: 'day', label: t.per_day },
              { value: 'job', label: t.per_job },
            ]}
          />
        </View>
      </View>

      <H2>{t.city}</H2>
      <Button title={t.useMyLocation} icon="locate" variant="secondary" onPress={() => void fillFromLocation()} style={{ marginBottom: spacing.md }} />
      <Field label={`${t.city} *`} value={city} onChangeText={(v) => { setCity(v); setCoords(null); }} />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Field label={t.state} value={state} onChangeText={(v) => { setState(v); setCoords(null); }} autoCapitalize="characters" maxLength={2} style={{ flex: 1 }} />
        <Field label={t.zip} value={zip} onChangeText={(v) => { setZip(v); setCoords(null); }} keyboardType="number-pad" style={{ flex: 1 }} />
      </View>
      <Field label={t.startDate} value={startDate} onChangeText={setStartDate} placeholder={t.startDatePh} />
      <Field label={`${t.contactPhone} *`} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

      <Button title={busy ? t.publishing : t.publish} onPress={publish} loading={busy} icon="megaphone" />
    </Screen>
  );
}
