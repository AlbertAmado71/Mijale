// Contractor Plus: "Measure from the air". Enter the property address, center the house on the state's aerial photo,
// tap the corners of the roof or yard, and choose the pitch and waste. The result is added to the quote as lines
// for the contractor to price. Only in the states listed in lib/measure.ts.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { useSubscription } from '../context/SubscriptionContext';
import { backend, type MeasureMove } from '../lib/backend';
import { crosses, PITCHES, pitchFactor, polygonArea, type Pt, shift, SQFT_PER_M2, squares, stateList, WASTES } from '../lib/measure';
import { colors, radius, spacing } from '../lib/theme';
import type { MeasureZoom, PropertyMeasure, QuoteSection } from '../lib/types';
import { Button, Chip, Field, Segmented } from './ui';
import { PlusCard } from './PlusCard';

export interface MeasuredLine {
  section: QuoteSection;
  description: string;
  qty: number;
}

type Mode = 'roof' | 'yard';

const fmt = (n: number, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const notify = (msg: string) => (Platform.OS === 'web' ? globalThis.alert?.(msg) : Alert.alert('MiJale', msg));

export function MeasureProperty({
  address: initialAddress,
  trade,
  onAdd,
}: {
  address: string;
  trade: string;
  onAdd: (lines: MeasuredLine[], address: string) => void;
}) {
  const { t, lang } = useApp();
  const { hasPlus } = useSubscription();
  const [open, setOpen] = useState(false);
  const [address, setAddress] = useState('');
  const [mode, setMode] = useState<Mode>('roof');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<PropertyMeasure | null>(null);
  // First center the house, then tap its corners.
  const [tracing, setTracing] = useState(false);
  // Corners as fractions of the photo (0 to 1), so they stay put if the screen size changes.
  const [pts, setPts] = useState<Pt[]>([]);
  const [width, setWidth] = useState(0);
  // No default: a wrong pitch changes the material by up to 40%.
  const [pitch, setPitch] = useState<number | null>(null);
  const [waste, setWaste] = useState(10);
  const photoRef = useRef<React.ComponentRef<typeof View>>(null);

  const reset = () => {
    setData(null);
    setPts([]);
    setPitch(null);
    setTracing(false);
    setError('');
  };

  const start = () => {
    if (!hasPlus) {
      router.push('/paywall?plan=plus');
      return;
    }
    reset();
    setAddress(initialAddress);
    setMode(trade === 'landscaping' ? 'yard' : 'roof');
    setWaste(10);
    setOpen(true);
  };

  const load = async (move?: MeasureMove) => {
    if (busy) return;
    if (!move) reset();
    setBusy(true);
    setError('');
    try {
      const d = await backend.measureProperty(move && data ? data.address : address.trim(), move);
      setData(d);
      setPts([]);
    } catch (e) {
      const m = (e as Error).message;
      if (m === 'PLUS_REQUIRED') {
        setOpen(false);
        router.push('/paywall?plan=plus');
        return;
      }
      setError(
        m === 'NOT_FOUND' ? t.measureNotFound : m === 'LIMIT' ? t.plusLimit : m === 'STATE_NOT_COVERED' ? t.measureNotHere : t.measureFailed,
      );
    } finally {
      setBusy(false);
    }
  };

  const span = data ? data.image_px * data.meters_per_px : 0; // meters across the photo
  const zoomTo = (zoom: MeasureZoom) => data && void load({ lat: data.lat, lng: data.lng, state: data.state, zoom });

  const tap = (p: Pt) => {
    if (!data || busy) return;
    if (tracing) setPts((xs) => [...xs, p]);
    else void load({ ...shift(data, (p.x - 0.5) * span, (0.5 - p.y) * span), state: data.state, zoom: data.zoom });
  };

  const crossed = crosses(pts);
  // Outline seen from above, in square feet.
  const flat = pts.length >= 3 && !crossed ? polygonArea(pts) * span ** 2 * SQFT_PER_M2 : 0;
  const roof = flat * pitchFactor(pitch ?? 0);
  const sq = squares(roof, waste);
  const canAdd = tracing && !busy && flat > 0 && (mode === 'yard' || pitch != null);

  const add = () => {
    if (!data || !canAdd) return;
    const lines: MeasuredLine[] =
      mode === 'yard'
        ? [{ section: 'labor', description: t.itemYard(fmt(flat)), qty: Math.round(flat) }]
        : [
            { section: 'materials', description: t.itemShingles(fmt(sq.withWaste, 1), fmt(roof * (1 + waste / 100))), qty: sq.withWaste },
            { section: 'labor', description: t.itemRoofLabor(fmt(sq.net, 1)), qty: sq.net },
          ];
    setOpen(false);
    onAdd(lines, data.address);
    notify(t.measureAdded);
  };

  const src = data?.image_asset ?? { uri: data?.image ? `data:image/jpeg;base64,${data.image}` : '' };

  return (
    <>
      <PlusCard icon="earth" title={t.measureTitle} sub={t.measureSub} onPress={start} />
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)} transparent={Platform.OS === 'web'}>
        <View style={s.sheet}>
          <View style={s.head}>
            <Text style={s.headTitle}>{t.measureTitle}</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t.cancel}>
              <Ionicons name="close" size={26} color={colors.muted} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }} keyboardShouldPersistTaps="handled">
            <Segmented
              options={[
                { value: 'roof', label: t.measureRoof },
                { value: 'yard', label: t.measureYard },
              ]}
              value={mode}
              onChange={(m) => {
                setMode(m);
                setPts([]);
              }}
            />
            <View style={{ height: spacing.md }} />
            <Field label={t.measureAddress} value={address} onChangeText={setAddress} autoComplete="street-address" returnKeyType="search" onSubmitEditing={() => void load()} />
            <Button title={t.measureGo} icon="search" onPress={() => void load()} loading={busy && !data} disabled={busy || address.trim().length < 5} />
            {busy && <Text style={s.working}>{t.measureWorking}</Text>}
            {error ? <Text style={s.error}>{error}</Text> : null}

            {data && (
              <>
                <Text style={s.found}>{data.address}</Text>
                <Text style={s.hint}>{tracing ? t.measureTrace(mode === 'roof' ? t.traceRoofHint : t.traceHint) : t.measureFind}</Text>
                <View style={s.imageWrap} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
                  <Pressable
                    ref={photoRef}
                    disabled={busy}
                    onPress={(e) => {
                      // Page coordinates work the same on iOS, Android and web (locationX does not on web).
                      const { pageX, pageY } = e.nativeEvent;
                      photoRef.current?.measure((_x, _y, w, h, left, top) => {
                        const x = (pageX - left) / w, y = (pageY - top) / h;
                        if (x >= 0 && y >= 0 && x <= 1 && y <= 1) tap({ x, y });
                      });
                    }}
                    style={{ width: '100%', aspectRatio: 1, opacity: busy ? 0.5 : 1 }}
                  >
                    <Image source={src} style={s.photo} resizeMode="cover" />
                    {!tracing && (
                      <View pointerEvents="none" style={s.centerWrap}>
                        <Ionicons name="add" size={40} color="#FACC15" />
                      </View>
                    )}
                    {pts.map((a, i) => {
                      const b = pts[(i + 1) % pts.length];
                      if (pts.length < 2 || (i === pts.length - 1 && pts.length < 3)) return null;
                      const p = { x: a.x * width, y: a.y * width }, q = { x: b.x * width, y: b.y * width };
                      const len = Math.hypot(q.x - p.x, q.y - p.y);
                      const angle = Math.atan2(q.y - p.y, q.x - p.x);
                      return (
                        <View
                          key={`e${i}`}
                          pointerEvents="none"
                          style={[
                            s.edge,
                            { width: len, left: (p.x + q.x) / 2 - len / 2, top: (p.y + q.y) / 2 - 1.5, transform: [{ rotate: `${angle}rad` }] },
                          ]}
                        />
                      );
                    })}
                    {pts.map((p, i) => (
                      <View key={`p${i}`} pointerEvents="none" style={[s.dot, { left: p.x * width - 7, top: p.y * width - 7 }]} />
                    ))}
                  </Pressable>
                </View>
                <View style={s.scaleRow}>
                  <View style={[s.scaleBar, { width: (20 / 3.28084 / span) * width }]} />
                  <Text style={s.scaleText}>20 ft</Text>
                  <Text style={s.credit}>{t.measureCredit(data.credit)}</Text>
                </View>

                {!tracing ? (
                  <>
                    <Button
                      title={data.zoom === 'far' ? t.measureZoomIn : t.measureZoomOut}
                      icon={data.zoom === 'far' ? 'add' : 'remove'}
                      variant="secondary"
                      onPress={() => zoomTo(data.zoom === 'far' ? 'near' : 'far')}
                      disabled={busy}
                      style={{ marginTop: spacing.md }}
                    />
                    <Text style={s.notice}>{t.measureCheck}</Text>
                    <Button title={t.measureThisHouse} icon="checkmark" onPress={() => setTracing(true)} disabled={busy} />
                  </>
                ) : (
                  <>
                    <View style={s.traceRow}>
                      <Button title={t.traceUndo} icon="arrow-undo" variant="secondary" onPress={() => setPts((p) => p.slice(0, -1))} disabled={!pts.length} style={{ flex: 1 }} />
                      <Button title={t.traceClear} icon="trash-outline" variant="secondary" onPress={() => setPts([])} disabled={!pts.length} style={{ flex: 1 }} />
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      hitSlop={8}
                      onPress={() => {
                        setTracing(false);
                        setPts([]);
                      }}
                    >
                      <Text style={s.link}>{t.measureChange}</Text>
                    </Pressable>
                    {crossed && <Text style={s.error}>{t.measureCrossed}</Text>}
                    {mode === 'roof' && (
                      <>
                        <Text style={s.label}>{t.pitchLabel}</Text>
                        <View style={s.chips}>
                          {PITCHES.map((r) => (
                            <Chip key={r} label={r ? `${r}/12` : t.pitchFlat} active={pitch === r} onPress={() => setPitch(r)} />
                          ))}
                        </View>
                        <Text style={s.label}>{t.wasteLabel}</Text>
                        <View style={s.chips}>
                          {WASTES.map((w) => (
                            <Chip key={w} label={`${w}%`} active={waste === w} onPress={() => setWaste(w)} />
                          ))}
                        </View>
                      </>
                    )}
                    {flat > 0 && (
                      <View style={s.card}>
                        <Stat label={t.traceArea} value={`${fmt(flat)} ${t.sqft}`} big={mode === 'yard'} />
                        {mode === 'roof' && pitch != null && (
                          <>
                            <Stat label={t.roofArea} value={`${fmt(roof)} ${t.sqft}`} />
                            <Stat label={t.roofSquares} value={fmt(sq.net, 1)} big />
                            <Stat label={t.roofWithWaste(waste)} value={fmt(sq.withWaste, 1)} />
                          </>
                        )}
                      </View>
                    )}
                    <Button title={t.measureAdd} icon="add-circle" onPress={add} disabled={!canAdd} style={{ marginTop: spacing.lg }} />
                  </>
                )}
              </>
            )}
            <Text style={s.disclaimer}>{t.measureDisclaimer}</Text>
            <Text style={s.disclaimer}>{t.measureStates(stateList(lang))}</Text>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

function Stat({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <View style={s.stat}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={[s.statValue, big && s.statBig]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg, paddingTop: spacing.xl },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  headTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  working: { textAlign: 'center', color: colors.primary, fontWeight: '700', marginTop: spacing.sm },
  error: { fontSize: 14, color: colors.danger, fontWeight: '600', marginTop: spacing.md },
  found: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm },
  notice: { fontSize: 14, color: colors.warning, fontWeight: '600', marginVertical: spacing.md, lineHeight: 20 },
  hint: { fontSize: 14, color: colors.muted, marginBottom: spacing.sm, lineHeight: 20 },
  card: {
    backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: '#C4B5FD',
    padding: spacing.md, marginVertical: spacing.sm,
  },
  stat: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingVertical: 4 },
  statLabel: { fontSize: 14, color: colors.muted, flex: 1 },
  statValue: { fontSize: 15, fontWeight: '700', color: colors.text },
  statBig: { fontSize: 20, fontWeight: '900', color: colors.text },
  link: { fontSize: 13, color: colors.primary, fontWeight: '700', marginTop: spacing.md, textDecorationLine: 'underline' },
  imageWrap: { width: '100%', maxWidth: 560, alignSelf: 'center', borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#333' },
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  centerWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  edge: { position: 'absolute', height: 3, backgroundColor: '#FACC15' },
  dot: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: '#FACC15', borderWidth: 2, borderColor: '#fff' },
  scaleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs, alignSelf: 'center', width: '100%', maxWidth: 560 },
  scaleBar: { height: 4, backgroundColor: colors.text, borderRadius: 2 },
  scaleText: { fontSize: 12, color: colors.muted },
  credit: { fontSize: 11, color: colors.muted, flex: 1, textAlign: 'right' },
  disclaimer: { fontSize: 12, color: colors.muted, lineHeight: 17, marginTop: spacing.lg },
  traceRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginTop: spacing.md, marginBottom: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
