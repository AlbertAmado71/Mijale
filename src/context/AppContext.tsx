import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { backend } from '../lib/backend';
import { STRINGS, type Strings } from '../lib/i18n';
import type { Lang, Profile } from '../lib/types';

const LANG_KEY = 'mijale.lang';

interface AppState {
  ready: boolean;
  userId: string | null;
  profile: Profile | null;
  lang: Lang;
  t: Strings;
  setLang(l: Lang): Promise<void>;
  refreshProfile(): Promise<Profile | null>;
  updateProfile(patch: Partial<Profile>): Promise<void>;
}

const Ctx = createContext<AppState | null>(null);

function deviceLang(): Lang {
  const code = getLocales()[0]?.languageCode;
  return code === 'en' ? 'en' : 'es';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [lang, setLangState] = useState<Lang>(deviceLang());

  const loadProfile = useCallback(async (id: string | null) => {
    if (!id) {
      setProfile(null);
      return null;
    }
    // A new sign-up's profile row is created by a database trigger; retry briefly.
    for (let i = 0; i < 5; i++) {
      const p = await backend.getProfile(id);
      if (p) {
        setProfile(p);
        setLangState(p.language);
        return p;
      }
      await new Promise((r) => setTimeout(r, 400));
    }
    return null;
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const saved = (await AsyncStorage.getItem(LANG_KEY)) as Lang | null;
      if (saved) setLangState(saved);
      const id = await backend.currentUserId();
      if (!alive) return;
      setUserId(id);
      await loadProfile(id);
      setReady(true);
    })();
    const off = backend.onAuthChange(async (id) => {
      setUserId(id);
      await loadProfile(id);
    });
    return () => {
      alive = false;
      off();
    };
  }, [loadProfile]);

  const setLang = useCallback(
    async (l: Lang) => {
      setLangState(l);
      await AsyncStorage.setItem(LANG_KEY, l);
      if (userId && profile && profile.language !== l) {
        setProfile(await backend.updateProfile(userId, { language: l }));
      }
    },
    [userId, profile],
  );

  const refreshProfile = useCallback(() => loadProfile(userId), [loadProfile, userId]);

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      if (!userId) return;
      setProfile(await backend.updateProfile(userId, patch));
    },
    [userId],
  );

  const value = useMemo<AppState>(
    () => ({ ready, userId, profile, lang, t: STRINGS[lang], setLang, refreshProfile, updateProfile }),
    [ready, userId, profile, lang, setLang, refreshProfile, updateProfile],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
