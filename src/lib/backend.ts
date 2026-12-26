import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { aiConsent } from './aiConsent';
import { config, isDemoMode } from './config';
import { demoDraft, demoMeasure, demoPhotoEstimate } from './demoDraft';
import { glossaryTranslate } from './glossary';
import { distanceMiles } from './geo';
import { TRIAL_DAYS } from './theme';
import type {
  Application, Job, JobSearch, Lang, PhotoEstimate, Profile, PropertyMeasure, Quote, QuoteDraft, Role,
} from './types';

export type TranslateKind = 'quote' | 'job' | 'message';
export type ReportReason = 'offensive' | 'spam' | 'scam' | 'other';
export interface BlockedUser {
  blocked_id: string;
  blocked_name: string;
}
export interface ReportInput {
  reason: ReportReason;
  reported_user_id?: string | null;
  job_id?: string;
  application_id?: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  full_name: string;
  role: Role;
  language: Lang;
  /** The user checked the terms of use box. */
  terms_accepted: boolean;
}

export type MeasureMove = Pick<PropertyMeasure, 'lat' | 'lng' | 'state' | 'zoom'>;

export interface Backend {
  mode: 'demo' | 'supabase';
  currentUserId(): Promise<string | null>;
  onAuthChange(cb: (userId: string | null) => void): () => void;
  /** Resolves needsConfirmation=true when the server requires email verification first. */
  signUp(input: SignUpInput): Promise<{ needsConfirmation: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  /** Permanently deletes the signed-in user's account and all their data. */
  deleteAccount(): Promise<void>;

  getProfile(userId: string): Promise<Profile | null>;
  updateProfile(userId: string, patch: Partial<Profile>): Promise<Profile>;
  /** The signed-in user's business logo as a data URL (data:image/...;base64,...), or null. */
  getLogo(): Promise<string | null>;
  /** Save (or with null, remove) the signed-in user's business logo. */
  setLogo(dataUrl: string | null): Promise<void>;

  listQuotes(): Promise<Quote[]>;
  getQuote(id: string): Promise<Quote | null>;
  saveQuote(q: Partial<Quote>): Promise<Quote>;
  deleteQuote(id: string): Promise<void>;

  searchJobs(s: JobSearch): Promise<Job[]>;
  myJobs(): Promise<Job[]>;
  getJob(id: string): Promise<Job | null>;
  /** Contact phone is only returned to users with an active trial or subscription. */
  getJobContact(id: string): Promise<string | null>;
  saveJob(j: Partial<Job> & { contact_phone?: string }): Promise<Job>;

  applyToJob(a: Omit<Application, 'id' | 'created_at' | 'worker_id'>): Promise<void>;
  listApplications(jobId: string): Promise<Application[]>;
  hasApplied(jobId: string): Promise<boolean>;

  translate(texts: string[], from: Lang, to: Lang, kind: TranslateKind): Promise<string[]>;
  /** Turn a dictated description of a job (speech transcript) into a quote draft, translated for the customer. */
  draftQuote(transcript: string, from: Lang, to: Lang): Promise<QuoteDraft>;
  /** Contractor Plus: a starting quote from 1-3 photos (base64 JPEG). Errors: PLUS_REQUIRED, LIMIT. */
  photoEstimate(input: PhotoEstimateInput): Promise<PhotoEstimate>;
  /**
   * Contractor Plus: aerial photo for an address. Pass `move` to get the photo around another point of a property
   * that was already found (does not count toward the monthly limit).
   * Errors: PLUS_REQUIRED, LIMIT, NOT_FOUND, STATE_NOT_COVERED, MEASURE_FAILED.
   */
  measureProperty(address: string, move?: MeasureMove): Promise<PropertyMeasure>;

  /** Records acceptance of the terms of use for the signed-in user. */
  acceptTerms(): Promise<void>;
  /** Report a job posting, an application or a user as objectionable. */
  report(r: ReportInput): Promise<void>;
  /** Hide this user's jobs and applications from me, and theirs from me. */
  blockUser(userId: string, name: string): Promise<void>;
  unblockUser(userId: string): Promise<void>;
  listBlocked(): Promise<BlockedUser[]>;
  /** Demo mode only: simulate a successful purchase. */
  demoGrantPro?(userId: string, days: number, plus?: boolean): Promise<void>;
}

export interface PhotoEstimateInput {
  images: string[];
  note: string;
  trade: string;
  location: string;
  from: Lang;
  to: Lang;
}

/** Maps an edge function error to the error message the app understands. */
function plusError(error: unknown, fallback: string): Error {
  const status = (error as { context?: Response } | null)?.context?.status;
  if (status === 402) return new Error('PLUS_REQUIRED');
  if (status === 429) return new Error('LIMIT');
  if (status === 404) return new Error('NOT_FOUND');
  if (status === 422) return new Error('STATE_NOT_COVERED');
  return new Error(fallback);
}

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

/* ------------------------------------------------------------------ */
/* Supabase backend                                                    */
/* ------------------------------------------------------------------ */

function createSupabaseBackend(): Backend {
  const sb: SupabaseClient = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });

  const me = async () => {
    const { data } = await sb.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new Error('Not signed in');
    return id;
  };
  /** Last check before anything goes to the AI provider; the screens ask with ensureAiConsent(). */
  const aiAllowed = async () => (await aiConsent.get(await me())) === 'yes';

  const check = <T>(res: { data: T; error: { message: string } | null }): T => {
    if (res.error) throw new Error(res.error.message);
    return res.data;
  };

  return {
    mode: 'supabase',
    async currentUserId() {
      const { data } = await sb.auth.getSession();
      return data.session?.user.id ?? null;
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, session) => cb(session?.user.id ?? null));
      return () => data.subscription.unsubscribe();
    },
    async signUp({ email, password, full_name, role, language, terms_accepted }) {
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { full_name, role, language, terms_accepted: terms_accepted ? 'true' : 'false' } },
      });
      if (error) throw new Error(error.message);
      return { needsConfirmation: !data.session };
    },
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
    },
    async signOut() {
      await sb.auth.signOut();
    },
    async deleteAccount() {
      check(await sb.rpc('delete_my_account'));
      await sb.auth.signOut();
    },

    async getProfile(userId) {
      return check(await sb.from('profiles').select('*').eq('id', userId).maybeSingle()) as Profile | null;
    },
    async updateProfile(userId, patch) {
      // trial_ends_at / pro_until are server-controlled; never send them from the client.
      const {
        trial_ends_at: _t,
        pro_until: _p,
        id: _i,
        created_at: _c,
        email: _e,
        terms_accepted_at: _a,
        ...safe
      } = patch;
      return check(
        await sb.from('profiles').update(safe).eq('id', userId).select('*').single(),
      ) as Profile;
    },

    async getLogo() {
      const row = check(await sb.from('business_logos').select('data_url').maybeSingle()) as { data_url: string } | null;
      return row?.data_url ?? null;
    },
    async setLogo(dataUrl) {
      const owner_id = await me();
      if (dataUrl) {
        check(
          await sb
            .from('business_logos')
            .upsert({ owner_id, data_url: dataUrl, updated_at: new Date().toISOString() }),
        );
      } else {
        check(await sb.from('business_logos').delete().eq('owner_id', owner_id));
      }
    },

    async listQuotes() {
      return check(
        await sb.from('quotes').select('*').order('created_at', { ascending: false }),
      ) as Quote[];
    },
    async getQuote(id) {
      return check(await sb.from('quotes').select('*').eq('id', id).maybeSingle()) as Quote | null;
    },
    async saveQuote(q) {
      const owner_id = await me();
      const { quote_number: _n, created_at: _c, ...row } = q;
      const res = q.id
        ? await sb.from('quotes').update(row).eq('id', q.id).select('*').single()
        : await sb.from('quotes').insert({ ...row, owner_id }).select('*').single();
      return check(res) as Quote;
    },
    async deleteQuote(id) {
      check(await sb.from('quotes').delete().eq('id', id));
    },

    async searchJobs(s) {
      return check(
        await sb.rpc('search_jobs', {
          p_lat: s.lat ?? null,
          p_lng: s.lng ?? null,
          p_radius_miles: s.radiusMiles,
          p_trade: s.trade ?? null,
          p_text: s.text?.trim() || null,
        }),
      ) as Job[];
    },
    async myJobs() {
      const id = await me();
      return check(
        await sb.from('jobs').select('*').eq('owner_id', id).order('created_at', { ascending: false }),
      ) as Job[];
    },
    async getJob(id) {
      return check(await sb.from('jobs').select('*').eq('id', id).maybeSingle()) as Job | null;
    },
    async getJobContact(id) {
      const { data, error } = await sb.rpc('get_job_contact', { p_job_id: id });
      if (error) return null;
      return (data as string | null) ?? null;
    },
    async saveJob(j) {
      const owner_id = await me();
      const { contact_phone, distance_miles: _d, created_at: _c, ...row } = j;
      const res = j.id
        ? await sb.from('jobs').update(row).eq('id', j.id).select('*').single()
        : await sb.from('jobs').insert({ ...row, owner_id }).select('*').single();
      const job = check(res) as Job;
      if (contact_phone !== undefined) {
        check(
          await sb.from('job_contacts').upsert({ job_id: job.id, phone: contact_phone }),
        );
      }
      return job;
    },

    async applyToJob(a) {
      const worker_id = await me();
      check(await sb.from('applications').insert({ ...a, worker_id }));
    },
    async listApplications(jobId) {
      return check(
        await sb
          .from('applications')
          .select('*')
          .eq('job_id', jobId)
          .order('created_at', { ascending: false }),
      ) as Application[];
    },
    async hasApplied(jobId) {
      const id = await me();
      const rows = check(
        await sb.from('applications').select('id').eq('job_id', jobId).eq('worker_id', id),
      ) as { id: string }[];
      return rows.length > 0;
    },

    async translate(texts, from, to, kind) {
      if (from === to) return texts;
      if (!(await aiAllowed())) return texts.map((t) => glossaryTranslate(t, from, to));
      const { data, error } = await sb.functions.invoke('translate', {
        body: { texts, from, to, kind },
      });
      if (error || !Array.isArray(data?.translations)) {
        const ctx = (error as { context?: Response } | null)?.context;
        if (ctx?.status === 402) throw new Error('SUBSCRIPTION_REQUIRED');
        // Network or service failure: degrade gracefully instead of blocking the user.
        return texts.map((t) => glossaryTranslate(t, from, to));
      }
      return data.translations as string[];
    },
    async draftQuote(transcript, from, to) {
      if (!(await aiAllowed())) throw new Error('DRAFT_FAILED');
      const { data, error } = await sb.functions.invoke('draft-quote', { body: { transcript, from, to } });
      if (error || !data?.draft) {
        const ctx = (error as { context?: Response } | null)?.context;
        if (ctx?.status === 402) throw new Error('SUBSCRIPTION_REQUIRED');
        throw new Error('DRAFT_FAILED');
      }
      return data.draft as QuoteDraft;
    },
    async photoEstimate(input) {
      if (!(await aiAllowed())) throw new Error('PHOTO_FAILED');
      const { data, error } = await sb.functions.invoke('photo-estimate', { body: input });
      if (error || !data?.estimate) throw plusError(error, 'PHOTO_FAILED');
      return data.estimate as PhotoEstimate;
    },
    async measureProperty(address, move) {
      const { data, error } = await sb.functions.invoke('measure-property', { body: { address, ...move } });
      if (error || !data?.image) throw plusError(error, 'MEASURE_FAILED');
      return data as PropertyMeasure;
    },

    async acceptTerms() {
      check(await sb.rpc('accept_terms'));
    },
    async report(r) {
      const reporter_id = await me();
      check(await sb.from('reports').insert({ ...r, reporter_id }));
    },
    async blockUser(userId, name) {
      const blocker_id = await me();
      check(
        await sb
          .from('blocks')
          .upsert({ blocker_id, blocked_id: userId, blocked_name: name }, { ignoreDuplicates: true }),
      );
    },
    async unblockUser(userId) {
      const blocker_id = await me();
      check(await sb.from('blocks').delete().eq('blocker_id', blocker_id).eq('blocked_id', userId));
    },
    async listBlocked() {
      return check(
        await sb.from('blocks').select('blocked_id, blocked_name').order('created_at', { ascending: false }),
      ) as BlockedUser[];
    },
  };
}

/* ------------------------------------------------------------------ */
/* Demo backend (on-device, AsyncStorage)                              */
/* ------------------------------------------------------------------ */

interface DemoDb {
  users: { id: string; email: string; password: string }[];
  profiles: Profile[];
  quotes: Quote[];
  jobs: (Job & { contact_phone: string })[];
  applications: Application[];
  session: string | null;
  blocks?: { blocker_id: string; blocked_id: string; blocked_name: string }[];
  reports?: (ReportInput & { reporter_id: string; created_at: string })[];
  /** Business logos by user id (data URLs). */
  logos?: Record<string, string>;
}

const DEMO_KEY = 'mijale.demo.db.v1';

const uuidish = () =>
  'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));

function seedJobs(): DemoDb['jobs'] {
  const now = Date.now();
  const mk = (
    i: number,
    p: Partial<Job> & { contact_phone: string },
  ): Job & { contact_phone: string } => ({
    id: `seed-${i}`,
    owner_id: 'seed-owner',
    owner_name: 'Construcciones Reyes LLC',
    title: '',
    title_tr: '',
    description: '',
    description_tr: '',
    source_lang: 'es',
    trade: 'general',
    pay_rate: 0,
    pay_type: 'hour',
    city: 'Houston',
    state: 'TX',
    zip: '77001',
    lat: 29.7604,
    lng: -95.3698,
    start_date: '',
    status: 'open',
    created_at: new Date(now - i * 3600_000 * 5).toISOString(),
    ...p,
  });
  return [
    mk(1, {
      title: 'Ayudante de pintura',
      title_tr: "Painter's helper",
      description: 'Se busca ayudante con experiencia en pintura interior. Lunes a viernes, 7am a 4pm.',
      description_tr: 'Looking for a helper with interior painting experience. Monday to Friday, 7am to 4pm.',
      trade: 'painting',
      pay_rate: 20,
      start_date: 'Inmediato',
      contact_phone: '+17135550101',
    }),
    mk(2, {
      title: 'Roofer with experience',
      title_tr: 'Techero con experiencia',
      description: 'Shingle roofing crew needs 2 experienced roofers. Must have own basic tools.',
      description_tr: 'Cuadrilla de techos de teja necesita 2 techeros con experiencia. Debe tener herramienta básica propia.',
      source_lang: 'en',
      owner_name: 'Lone Star Roofing',
      trade: 'roofing',
      pay_rate: 220,
      pay_type: 'day',
      city: 'Pasadena',
      zip: '77502',
      lat: 29.6911,
      lng: -95.2091,
      start_date: 'Next Monday',
      contact_phone: '+17135550102',
    }),
    mk(3, {
      title: 'Instalador de azulejo',
      title_tr: 'Tile installer',
      description: 'Remodelación de 3 baños. Pago por trabajo terminado.',
      description_tr: 'Remodel of 3 bathrooms. Paid per completed job.',
      trade: 'tile',
      pay_rate: 2400,
      pay_type: 'job',
      city: 'Katy',
      zip: '77494',
      lat: 29.7858,
      lng: -95.8245,
      start_date: '15 de enero',
      contact_phone: '+17135550103',
    }),
    mk(4, {
      title: 'Landscaping crew member',
      title_tr: 'Trabajador de jardinería',
      description: 'Weekly residential maintenance: mowing, trimming, cleanup. Full-time.',
      description_tr: 'Mantenimiento residencial semanal: cortar pasto, podar y limpiar. Tiempo completo.',
      source_lang: 'en',
      owner_name: 'GreenWay Lawn Care',
      trade: 'landscaping',
      pay_rate: 17,
      city: 'Dallas',
      zip: '75201',
      lat: 32.7767,
      lng: -96.797,
      start_date: 'ASAP',
      contact_phone: '+12145550104',
    }),
  ];
}

function createDemoBackend(): Backend {
  let cache: DemoDb | null = null;
  const listeners = new Set<(id: string | null) => void>();

  const load = async (): Promise<DemoDb> => {
    if (cache) return cache;
    const raw = await AsyncStorage.getItem(DEMO_KEY);
    cache = raw
      ? (JSON.parse(raw) as DemoDb)
      : { users: [], profiles: [], quotes: [], jobs: seedJobs(), applications: [], session: null };
    return cache;
  };
  const persist = async () => {
    if (cache) await AsyncStorage.setItem(DEMO_KEY, JSON.stringify(cache));
  };
  const me = async () => {
    const db = await load();
    if (!db.session) throw new Error('Not signed in');
    return db.session;
  };
  const emit = (id: string | null) => listeners.forEach((l) => l(id));
  const hasAccess = (p?: Profile) =>
    !!p &&
    (Date.parse(p.trial_ends_at) > Date.now() ||
      (!!p.pro_until && Date.parse(p.pro_until) > Date.now()) ||
      (!!p.plus_until && Date.parse(p.plus_until) > Date.now()));
  const hasPlus = (p?: Profile) =>
    !!p &&
    p.role === 'contractor' &&
    (Date.parse(p.trial_ends_at) > Date.now() || (!!p.plus_until && Date.parse(p.plus_until) > Date.now()));
  const strip = ({ contact_phone: _c, ...j }: Job & { contact_phone: string }): Job => j;
  const blockedEither = (db: DemoDb, a: string | null, b: string) =>
    !!a && (db.blocks ?? []).some((x) => (x.blocker_id === a && x.blocked_id === b) || (x.blocker_id === b && x.blocked_id === a));
  const visibleJob = (db: DemoDb, j: Job) =>
    j.owner_id === db.session ||
    (!blockedEither(db, db.session, j.owner_id) &&
      !(db.reports ?? []).some((r) => r.job_id === j.id && r.reporter_id === db.session));

  return {
    mode: 'demo',
    async currentUserId() {
      return (await load()).session;
    },
    onAuthChange(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    async signUp({ email, password, full_name, role, language, terms_accepted }) {
      const db = await load();
      const e = email.trim().toLowerCase();
      if (db.users.some((u) => u.email === e)) throw new Error('Email already registered');
      const id = uid();
      db.users.push({ id, email: e, password });
      const now = new Date();
      db.profiles.push({
        id,
        email: e,
        full_name,
        role,
        language,
        phone: '',
        business_name: '',
        license_number: '',
        trades: [],
        city: '',
        zip: '',
        created_at: now.toISOString(),
        trial_ends_at: new Date(now.getTime() + TRIAL_DAYS * 86400_000).toISOString(),
        pro_until: null,
        terms_accepted_at: terms_accepted ? now.toISOString() : null,
      });
      db.session = id;
      await persist();
      emit(id);
      return { needsConfirmation: false };
    },
    async signIn(email, password) {
      const db = await load();
      const u = db.users.find((x) => x.email === email.trim().toLowerCase());
      if (!u || u.password !== password) throw new Error('Invalid email or password');
      db.session = u.id;
      await persist();
      emit(u.id);
    },
    async signOut() {
      const db = await load();
      db.session = null;
      await persist();
      emit(null);
    },
    async deleteAccount() {
      const db = await load();
      const id = db.session;
      if (!id) return;
      const myJobs = new Set(db.jobs.filter((j) => j.owner_id === id).map((j) => j.id));
      db.users = db.users.filter((u) => u.id !== id);
      db.profiles = db.profiles.filter((p) => p.id !== id);
      db.quotes = db.quotes.filter((q) => q.owner_id !== id);
      db.jobs = db.jobs.filter((j) => j.owner_id !== id);
      db.applications = db.applications.filter((a) => a.worker_id !== id && !myJobs.has(a.job_id));
      db.blocks = (db.blocks ?? []).filter((b) => b.blocker_id !== id && b.blocked_id !== id);
      db.reports = (db.reports ?? []).filter((r) => r.reporter_id !== id);
      if (db.logos) delete db.logos[id];
      db.session = null;
      await persist();
      emit(null);
    },

    async getProfile(userId) {
      return (await load()).profiles.find((p) => p.id === userId) ?? null;
    },
    async updateProfile(userId, patch) {
      const db = await load();
      const i = db.profiles.findIndex((p) => p.id === userId);
      const { trial_ends_at: _t, pro_until: _p, id: _i, ...safe } = patch;
      db.profiles[i] = { ...db.profiles[i], ...safe };
      await persist();
      return db.profiles[i];
    },

    async getLogo() {
      const db = await load();
      return (db.session && db.logos?.[db.session]) || null;
    },
    async setLogo(dataUrl) {
      const db = await load();
      const id = await me();
      db.logos = { ...(db.logos ?? {}) };
      if (dataUrl) db.logos[id] = dataUrl;
      else delete db.logos[id];
      await persist();
    },

    async listQuotes() {
      const id = await me();
      return (await load()).quotes
        .filter((q) => q.owner_id === id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async getQuote(id) {
      return (await load()).quotes.find((q) => q.id === id) ?? null;
    },
    async saveQuote(q) {
      const db = await load();
      const owner = await me();
      if (!q.id && !hasAccess(db.profiles.find((p) => p.id === owner))) {
        throw new Error('SUBSCRIPTION_REQUIRED');
      }
      if (q.id) {
        const i = db.quotes.findIndex((x) => x.id === q.id);
        db.quotes[i] = { ...db.quotes[i], ...q } as Quote;
        await persist();
        return db.quotes[i];
      }
      const mine = db.quotes.filter((x) => x.owner_id === owner);
      const quote = {
        status: 'draft',
        ...q,
        id: uid(),
        owner_id: owner,
        share_token: `${uuidish()}`,
        quote_number: 1000 + mine.length + 1,
        created_at: new Date().toISOString(),
      } as Quote;
      db.quotes.push(quote);
      await persist();
      return quote;
    },
    async deleteQuote(id) {
      const db = await load();
      db.quotes = db.quotes.filter((q) => q.id !== id);
      await persist();
    },

    async searchJobs(s) {
      const db = await load();
      const text = s.text?.trim().toLowerCase();
      return db.jobs
        .filter((j) => j.status === 'open' && visibleJob(db, j))
        .filter((j) => !s.trade || j.trade === s.trade)
        .map((j) => ({
          ...strip(j),
          distance_miles:
            s.lat != null && s.lng != null && j.lat != null && j.lng != null
              ? distanceMiles(s.lat, s.lng, j.lat, j.lng)
              : null,
        }))
        .filter((j) => {
          if (j.distance_miles != null) return j.distance_miles <= s.radiusMiles;
          if (text) return j.city.toLowerCase().includes(text) || j.zip.startsWith(text);
          return true;
        })
        .sort((a, b) =>
          a.distance_miles != null && b.distance_miles != null
            ? a.distance_miles - b.distance_miles
            : b.created_at.localeCompare(a.created_at),
        );
    },
    async myJobs() {
      const id = await me();
      return (await load()).jobs
        .filter((j) => j.owner_id === id)
        .map(strip)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async getJob(id) {
      const db = await load();
      const j = db.jobs.find((x) => x.id === id);
      return j && visibleJob(db, j) ? strip(j) : null;
    },
    async getJobContact(id) {
      const db = await load();
      const p = db.profiles.find((x) => x.id === db.session);
      const j = db.jobs.find((x) => x.id === id);
      if (!j || blockedEither(db, db.session, j.owner_id)) return null;
      return hasAccess(p) || j.owner_id === p?.id ? j.contact_phone : null;
    },
    async saveJob(j) {
      const db = await load();
      const owner = await me();
      const profile = db.profiles.find((p) => p.id === owner);
      if (j.id) {
        const i = db.jobs.findIndex((x) => x.id === j.id);
        db.jobs[i] = { ...db.jobs[i], ...j } as Job & { contact_phone: string };
        await persist();
        return strip(db.jobs[i]);
      }
      if (!hasAccess(profile)) throw new Error('SUBSCRIPTION_REQUIRED');
      const job = {
        status: 'open',
        contact_phone: '',
        ...j,
        id: uid(),
        owner_id: owner,
        owner_name: profile?.business_name || profile?.full_name || '',
        created_at: new Date().toISOString(),
      } as Job & { contact_phone: string };
      db.jobs.push(job);
      await persist();
      return strip(job);
    },

    async applyToJob(a) {
      const db = await load();
      const worker = await me();
      if (!hasAccess(db.profiles.find((p) => p.id === worker))) throw new Error('SUBSCRIPTION_REQUIRED');
      db.applications.push({ ...a, id: uid(), worker_id: worker, created_at: new Date().toISOString() });
      await persist();
    },
    async listApplications(jobId) {
      const db = await load();
      return db.applications
        .filter((a) => a.job_id === jobId && !blockedEither(db, db.session, a.worker_id))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async hasApplied(jobId) {
      const db = await load();
      return db.applications.some((a) => a.job_id === jobId && a.worker_id === db.session);
    },

    async translate(texts, from, to) {
      return texts.map((t) => glossaryTranslate(t, from, to));
    },
    async draftQuote(transcript, from, to) {
      return demoDraft(transcript, from, to);
    },
    async photoEstimate(input) {
      const db = await load();
      if (!hasPlus(db.profiles.find((p) => p.id === db.session))) throw new Error('PLUS_REQUIRED');
      await new Promise((r) => setTimeout(r, 1200));
      return demoPhotoEstimate(input.note, input.from, input.to);
    },
    async measureProperty(address, move) {
      const db = await load();
      if (!hasPlus(db.profiles.find((p) => p.id === db.session))) throw new Error('PLUS_REQUIRED');
      await new Promise((r) => setTimeout(r, 900));
      return demoMeasure(address, move);
    },
    async acceptTerms() {
      const db = await load();
      // Replace the object (not mutate it) so React sees the profile change.
      db.profiles = db.profiles.map((x) =>
        x.id === db.session ? { ...x, terms_accepted_at: new Date().toISOString() } : x,
      );
      await persist();
    },
    async report(r) {
      const db = await load();
      const reporter_id = await me();
      (db.reports ??= []).push({ ...r, reporter_id, created_at: new Date().toISOString() });
      await persist();
    },
    async blockUser(userId, name) {
      const db = await load();
      const blocker_id = await me();
      db.blocks ??= [];
      if (!db.blocks.some((b) => b.blocker_id === blocker_id && b.blocked_id === userId))
        db.blocks.push({ blocker_id, blocked_id: userId, blocked_name: name });
      await persist();
    },
    async unblockUser(userId) {
      const db = await load();
      db.blocks = (db.blocks ?? []).filter((b) => !(b.blocker_id === db.session && b.blocked_id === userId));
      await persist();
    },
    async listBlocked() {
      const db = await load();
      return (db.blocks ?? [])
        .filter((b) => b.blocker_id === db.session)
        .map(({ blocked_id, blocked_name }) => ({ blocked_id, blocked_name }));
    },
    async demoGrantPro(userId, days, plus) {
      const db = await load();
      const pro_until = new Date(Date.now() + days * 86400_000).toISOString();
      db.profiles = db.profiles.map((p) =>
        p.id === userId ? { ...p, pro_until, plus_until: plus ? pro_until : p.plus_until ?? null } : p,
      );
      await persist();
    },
  };
}

export const backend: Backend = isDemoMode ? createDemoBackend() : createSupabaseBackend();
