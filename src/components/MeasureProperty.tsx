// Contractor Plus: "Measure by satellite". Enter the property address and get the roof size and pitch
// (from Google's 3D roof data when available), or tap the corners of a yard or roof on the aerial photo
// to measure its area. The result is added to the quote as lines for the contractor to price.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { useSubscription } from '../context/SubscriptionContext';
import { backend } from '../lib/backend';
import { colors, radius, spacing } from '../lib/theme';
import type { PropertyMeasure, QuoteSection } from '../lib/types';
import { Button, Chip, Field, Segmented } from './ui';
import { PLUS_COLOR, PlusCard } from './PlusCard';

export interface MeasuredLine {
  section: QuoteSection;
  description: string;
  qty: number;
}

type Mode = 'roof' | 'yard';
type Pt = { x: number; y: number };

const SQFT_PER_M2 = 10.7639;
const PITCHES = [0, 4, 6, 8, 10, 12];
const fmt = (n: number, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const notify = (msg: string) => (Platform.OS === 'web' ? globalThis.alert?.(msg) : Alert.alert('MiJale', msg));

/** Area of a polygon (shoelace formula), in the points' units squared. */
function polygonArea(pts: Pt[]) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

/** Roof surface is larger than its outline seen from above: multiply by the slope factor. */
const pitchFactor = (rise: number) => Math.sqrt(1 + (rise / 12) ** 2);

export function MeasureProperty({
  address: initialAddress,
  trade,
  onAdd,
}: {
  address: string;
  trade: string;
  onAdd: (lines: MeasuredLine[], address: string) => void;
}) {
  const { t } = useApp();
  const { hasPlus } = useSubscription();
  const [open, setOpen] = useState(false);
  const [address, setAddress] = useState('');
  const [mode, setMode] = useState<Mode>('roof');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<PropertyMeasure | null>(null);
  const [pts, setPts] = useState<Pt[]>([]);
  const [width, setWidth] = useState(0);
  const [pitch, setPitch] = useState(6);
  const [tracing, setTracing] = useState(false);
  const photoRef = useRef<React.ComponentRef<typeof View>>(null);

  const start = () => {
    if (!hasPlus) {
      router.push('/paywall?plan=plus');
      return;
    }
    setAddress(initialAddress);
    setMode(trade === 'landscaping' ? 'yard' : 'roof');
    setData(null);
    setPts([]);
    setError('');
    setTracing(false);
    setOpen(true);
  };

  const search = async () => {
    setBusy(true);
    setError('');
    setPts([]);
    try {
      const d = await backend.measureProperty(address.trim());
      setData(d);
      setTracing(!d.roof);
      if (d.roof?.pitch_rise != null) setPitch(PITCHES.reduce((a, b) => (Math.abs(b - d.roof!.pitch_rise!) < Math.abs(a - d.roof!.pitch_rise!) ? b : a)));
    } catch (e) {
      const m = (e as Error).message;
      if (m === 'PLUS_REQUIRED') {
        setOpen(false);
        router.push('/paywall?plan=plus');
        return;
      }
      setError(
        m === 'NOT_FOUND' ? t.measureNotFound : m === 'LIMIT' ? t.plusLimit : m === 'NOT_CONFIGURED' ? t.plusNotConfigured : t.measureFailed,
      );
    } finally {
      setBusy(false);
    }
  };

  // Traced area in square feet (outline seen from above).
  const tracedSqft =
    data && width && pts.length >= 3
      ? polygonArea(pts) * (data.image_px / width) ** 2 * data.meters_per_px ** 2 * SQFT_PER_M2
      : 0;

  const roofLines = (areaSqft: number, wastePct: number): MeasuredLine[] => {
    const squares = Math.round(areaSqft / 10) / 10;
    const withWaste = Math.ceil(((areaSqft * (1 + wastePct / 100)) / 100) * 3) / 3;
    const ws = fmt(withWaste, 1);
    return [
      { section: 'materials', description: t.itemShingles(ws, fmt(areaSqft * (1 + wastePct / 100))), qty: Number(withWaste.toFixed(1)) },
      { section: 'labor', description: t.itemRoofLabor(fmt(squares, 1)), qty: squares },
    ];
  };

  const add = () => {
    if (!data) return;
    let lines: MeasuredLine[];
    if (mode === 'yard') lines = [{ section: 'labor', description: t.itemYard(fmt(tracedSqft)), qty: Math.round(tracedSqft) }];
    else if (data.roof && !tracing) lines = roofLines(data.roof.area_sqft, data.roof.waste_pct);
    else lines = roofLines(tracedSqft * pitchFactor(pitch), 10);
    setOpen(false);
    onAdd(lines, data.address);
    notify(t.measureAdded);
  };

  const canAdd = !!data && (mode === 'roof' && data.roof && !tracing ? true : tracedSqft > 0);
  const scale = data && width ? width / data.image_px : 1;
  const src = data?.image_asset ?? { uri: data?.image ? `data:image/jpeg;base64,${data.image}` : '' };
  const showTrace = !!data && (mode === 'yard' || tracing);

  return (
    <>
      <PlusCard icon="earth" title={t.measureTitle} sub={t.measureSub} onPress={start} />
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)} transparent={Platform.OS === 'web'}>
        <View style={s.sheet}>
          <View style={s.head}>
            <Text style={s.headTitle}>{t.measureTitle}</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityLabel={t.cancel}>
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
            <Field label={t.measureAddress} value={address} onChangeText={setAddress} autoComplete="street-address" returnKeyType="search" onSubmitEditing={() => void search()} />
            <Button title={t.measureGo} icon="search" onPress={() => void search()} loading={busy} disabled={address.trim().length < 5} />
            {busy && <Text style={s.working}>{t.measureWorking}</Text>}
            {error ? <Text style={s.error}>{error}</Text> : null}

            {data && (
              <>
                <Text style={s.found}>{data.address}</Text>

                {mode === 'roof' && data.roof && !tracing && (
                  <View style={s.card}>
                    <Text style={s.cardTitle}>{t.roofFound}</Text>
                    <Stat label={t.roofArea} value={`${fmt(data.roof.area_sqft)} ${t.sqft}`} big />
                    <Stat label={t.roofSquares} value={fmt(data.roof.squares, 1)} />
                    <Stat label={t.roofWithWaste(data.roof.waste_pct)} value={fmt(data.roof.squares_with_waste, 1)} />
                    {data.roof.pitch_rise != null && (
                      <Stat label={t.roofPitch} value={data.roof.pitch_rise ? `${data.roof.pitch_rise}/12 (${fmt(data.roof.pitch_degrees ?? 0)}°)` : t.pitchFlat} />
                    )}
                    {data.roof.facets > 0 && <Stat label={t.roofFacets} value={String(data.roof.facets)} />}
                    {data.roof.footprint_sqft ? <Stat label={t.roofFootprint} value={`${fmt(data.roof.footprint_sqft)} ${t.sqft}`} /> : null}
                    <Text style={s.source}>{t.roofSource(data.roof.imagery_date)}</Text>
                    <Pressable onPress={() => { setTracing(true); setPts([]); }} hitSlop={6}>
                      <Text style={s.link}>{t.traceRoofHint}</Text>
                    </Pressable>
                  </View>
                )}
                {mode === 'roof' && !data.roof && <Text style={s.notice}>{t.roofNoData}</Text>}

                {showTrace && <Text style={s.hint}>{mode === 'roof' ? t.traceRoofHint : t.traceHint}</Text>}
                <View
                  style={s.imageWrap}
                  onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
                >
                  <Pressable
                    ref={photoRef}
                    disabled={!showTrace}
                    onPress={(e) => {
                      // Page coordinates work the same on iOS, Android and web (locationX does not on web).
                      const { pageX, pageY } = e.nativeEvent;
                      photoRef.current?.measure((_x, _y, w, h, left, top) => {
                        const x = pageX - left, y = pageY - top;
                        if (x >= 0 && y >= 0 && x <= w && y <= h) setPts((p) => [...p, { x, y }]);
                      });
                    }}
                    style={{ width: '100%', aspectRatio: 1 }}
                  >
                    <Image source={src} style={s.photo} resizeMode="cover" />
                    {pts.map((p, i) => {
                      const q = pts[(i + 1) % pts.length];
                      if (pts.length < 2 || (i === pts.length - 1 && pts.length < 3)) return null;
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
                      <View key={`p${i}`} pointerEvents="none" style={[s.dot, { left: p.x - 7, top: p.y - 7 }]} />
                    ))}
                  </Pressable>
                </View>
                {/* Scale bar: 20 ft */}
                {width > 0 && (
                  <View style={s.scaleRow}>
                    <View style={[s.scaleBar, { width: (20 / 3.28084 / data.meters_per_px) * scale }]} />
                    <Text style={s.scaleText}>20 ft</Text>
                  </View>
                )}

                {showTrace && (
                  <>
                    <View style={s.traceRow}>
                      <Button title={t.traceUndo} icon="arrow-undo" variant="secondary" onPress={() => setPts((p) => p.slice(0, -1))} disabled={!pts.length} style={{ flex: 1 }} />
                      <Button title={t.traceClear} icon="trash-outline" variant="secondary" onPress={() => setPts([])} disabled={!pts.length} style={{ flex: 1 }} />
                    </View>
                    {mode === 'roof' && (
                      <>
                        <Text style={s.label}>{t.pitchLabel}</Text>
                        <View style={s.chips}>
                          {PITCHES.map((r) => (
                            <Chip key={r} label={r ? `${r}/12` : t.pitchFlat} active={pitch === r} onPress={() => setPitch(r)} />
                          ))}
                        </View>
                      </>
                    )}
                    {tracedSqft > 0 && (
                      <View style={s.card}>
                        <Stat label={t.traceArea} value={`${fmt(tracedSqft)} ${t.sqft}`} big={mode === 'yard'} />
                        {mode === 'roof' && (
                          <>
                            <Stat label={t.roofArea} value={`${fmt(tracedSqft * pitchFactor(pitch))} ${t.sqft}`} big />
                            <Stat label={t.roofSquares} value={fmt((tracedSqft * pitchFactor(pitch)) / 100, 1)} />
                          </>
                        )}
                      </View>
                    )}
                  </>
                )}
                <Button title={t.measureAdd} icon="add-circle" onPress={add} disabled={!canAdd} style={{ marginTop: spacing.lg }} />
              </>
            )}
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
  notice: { fontSize: 14, color: colors.warning, fontWeight: '600', marginBottom: spacing.sm, lineHeight: 20 },
  hint: { fontSize: 14, color: colors.muted, marginBottom: spacing.sm, lineHeight: 20 },
  card: {
    backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: '#C4B5FD',
    padding: spacing.md, marginVertical: spacing.sm,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: PLUS_COLOR, marginBottom: spacing.xs },
  stat: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingVertical: 4 },
  statLabel: { fontSize: 14, color: colors.muted, flex: 1 },
  statValue: { fontSize: 15, fontWeight: '700', color: colors.text },
  statBig: { fontSize: 20, fontWeight: '900', color: colors.text },
  source: { fontSize: 11, color: colors.muted, marginTop: spacing.sm },
  link: { fontSize: 13, color: PLUS_COLOR, fontWeight: '700', marginTop: spacing.sm, textDecorationLine: 'underline' },
  imageWrap: { width: '100%', maxWidth: 560, alignSelf: 'center', borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#333' },
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  edge: { position: 'absolute', height: 3, backgroundColor: '#FACC15' },
  dot: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: '#FACC15', borderWidth: 2, borderColor: '#fff' },
  scaleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs, alignSelf: 'center', width: '100%', maxWidth: 560 },
  scaleBar: { height: 4, backgroundColor: colors.text, borderRadius: 2 },
  scaleText: { fontSize: 12, color: colors.muted },
  traceRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginTop: spacing.md, marginBottom: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
