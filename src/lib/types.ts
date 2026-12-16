export type Lang = 'es' | 'en';
export type Role = 'contractor' | 'worker';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  language: Lang;
  phone: string;
  business_name: string;
  license_number: string;
  /** Letterhead details printed on quote PDFs (contractors). */
  business_address?: string;
  business_email?: string;
  website?: string;
  trades: string[];
  city: string;
  zip: string;
  created_at: string;
  /** End of the free trial (ISO). Set by the server on sign-up. */
  trial_ends_at: string;
  /** Paid access until this date (ISO). Maintained by the RevenueCat webhook. */
  pro_until: string | null;
  /** When the user accepted the terms of use (required before using the app). */
  terms_accepted_at?: string | null;
}

export interface LineItem {
  id: string;
  description: string;
  description_tr: string;
  qty: number;
  unit_price: number;
  /** Section of the quote this line belongs to (labor, materials...). Missing on old quotes. */
  section?: QuoteSection;
}

export type QuoteSection = 'labor' | 'materials' | 'equipment' | 'permits' | 'cleanup' | 'other';

/** A quote prepared by MiJale from a dictated (spoken) description. */
export interface QuoteDraft {
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  job_address: string;
  trade: string;
  title: string;
  title_tr: string;
  notes: string;
  notes_tr: string;
  /** Percent, or -1 when it was not said. */
  tax_rate: number;
  items: (Omit<LineItem, 'id'> & { section: QuoteSection; price_missing: boolean })[];
}

export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'declined';

export interface Quote {
  id: string;
  owner_id: string;
  quote_number: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  job_address: string;
  title: string;
  title_tr: string;
  notes: string;
  notes_tr: string;
  /** Trade key (see TRADES); sets the quote's icon. */
  trade: string;
  items: LineItem[];
  tax_rate: number;
  valid_days: number;
  /** Language the contractor wrote in. */
  source_lang: Lang;
  /** Language the customer reads. */
  target_lang: Lang;
  status: QuoteStatus;
  created_at: string;
  /** Random token in the customer link (set by the server). */
  share_token?: string;
  /** First time the customer opened the link. */
  viewed_at?: string | null;
  /** When the customer approved or declined from the link, and the name they typed. */
  responded_at?: string | null;
  response_name?: string;
  response_note?: string;
}

export type PayType = 'hour' | 'day' | 'job';

export interface Job {
  id: string;
  owner_id: string;
  owner_name: string;
  title: string;
  title_tr: string;
  description: string;
  description_tr: string;
  source_lang: Lang;
  trade: string;
  pay_rate: number;
  pay_type: PayType;
  city: string;
  state: string;
  zip: string;
  lat: number | null;
  lng: number | null;
  start_date: string;
  status: 'open' | 'closed';
  created_at: string;
  /** Present on search results. */
  distance_miles?: number | null;
}

export interface Application {
  id: string;
  job_id: string;
  worker_id: string;
  worker_name: string;
  worker_phone: string;
  message: string;
  message_tr: string;
  source_lang: Lang;
  created_at: string;
}

export interface JobSearch {
  lat?: number | null;
  lng?: number | null;
  radiusMiles: number;
  text?: string;
  trade?: string | null;
}
