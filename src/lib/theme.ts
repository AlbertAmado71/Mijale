export const colors = {
  primary: '#C2410C', // terracotta
  primaryDark: '#9A3412',
  primarySoft: '#FFEDD5',
  accent: '#0F766E',
  accentSoft: '#CCFBF1',
  bg: '#FAF7F2',
  card: '#FFFFFF',
  text: '#1C1917',
  muted: '#78716C',
  border: '#E7E5E4',
  danger: '#B91C1C',
  success: '#15803D',
  warning: '#B45309',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 };

export const TRIAL_DAYS = 14;

export const quoteStatusColor = {
  draft: colors.muted,
  sent: colors.accent,
  accepted: colors.success,
  declined: colors.danger,
} as const;
