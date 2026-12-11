import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { JobCard } from '../../components/JobCard';
import { Button, Chip, Empty, Muted, TradePicker, TrialBanner } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { useSubscription } from '../../context/SubscriptionContext';
import { backend } from '../../lib/backend';
import { currentPlace, geocode } from '../../lib/geo';
import { colors, radius, spacing } from '../../lib/theme';
import type { Job } from '../../lib/types';

const RADII = [10, 25, 50, 100];

function MyPostings() {
  const { t } = useApp();
  const { hasAccess } = useSubscription();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setJobs(await backend.myJobs());
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <View style={{ flex: 1, padding: spacing.lg }}>
      <TrialBanner />
      <Button
        title={t.postJob}
        icon="megaphone"
        onPress={() => router.push(hasAccess ? '/job/new' : '/paywall')}
        style={{ marginBottom: spacing.lg }}
      />
      <FlatList
        data={jobs}
        keyExtractor={(j) => j.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        ListEmptyComponent={loading ? undefined : <Empty icon="megaphone-outline" text={t.noPostings} />}
        renderItem={({ item }) => <JobCard job={item} />}
      />
    </View>
  );
}

function FindWork() {
  const { t, profile } = useApp();
  const [query, setQuery] = useState(profile?.zip || profile?.city || '');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusMiles, setRadius] = useState(25);
  const [trade, setTrade] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);

  const run = useCallback(
    async (c = coords) => {
      setLoading(true);
      try {
        setJobs(
          await backend.searchJobs({ lat: c?.lat, lng: c?.lng, radiusMiles, trade, text: c ? undefined : query }),
        );
      } catch (e) {
        Alert.alert(t.error, (e as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [coords, radiusMiles, trade, query, t],
  );

  // Re-run when filters change.
  useEffect(() => {
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radiusMiles, trade, coords]);

  const searchPlace = async () => {
    if (!query.trim()) {
      setCoords(null);
      return;
    }
    setLoading(true);
    const p = await geocode(query);
    setLoading(false);
    if (p) setCoords({ lat: p.lat, lng: p.lng });
    else {
      // Fall back to a city/ZIP text match.
      setCoords(null);
      void run(null);
    }
  };

  const useLocation = async () => {
    setLoading(true);
    try {
      const p = await currentPlace();
      if (!p) {
        Alert.alert(t.error, t.locationDenied);
        return;
      }
      setQuery(p.zip || p.city || t.useMyLocation);
      setCoords({ lat: p.lat, lng: p.lng });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: spacing.lg }}>
      <TrialBanner />
      <View style={s.search}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={searchPlace}
          returnKeyType="search"
          placeholder={t.searchPh}
          placeholderTextColor={colors.muted}
          style={s.input}
        />
        <Pressable onPress={useLocation} hitSlop={10} accessibilityLabel={t.useMyLocation}>
          <Ionicons name="locate" size={22} color={colors.primary} />
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, marginBottom: spacing.sm }}
        contentContainerStyle={{ alignItems: 'center' }}
      >
        <Muted style={{ marginRight: spacing.sm }}>{t.radius}:</Muted>
        {RADII.map((r) => (
          <Chip key={r} label={`${r} ${t.miles}`} active={radiusMiles === r} onPress={() => setRadius(r)} />
        ))}
      </ScrollView>
      <TradePicker value={trade} onChange={setTrade} allowAll />
      {loading && jobs.length === 0 ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={(j) => j.id}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={() => run()} />}
          ListEmptyComponent={<Empty icon="briefcase-outline" text={t.noJobs} />}
          renderItem={({ item }) => <JobCard job={item} />}
        />
      )}
    </View>
  );
}

export default function JobsTab() {
  const { profile } = useApp();
  return profile?.role === 'contractor' ? <MyPostings /> : <FindWork />;
}

const s = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  input: { flex: 1, paddingVertical: 12, fontSize: 16, color: colors.text },
});
