export const colors = {
  primary: '#4A74F5',
  primaryDark: '#3A5FD4',
  primaryLight: '#E8EEFE',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',

  text: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  textInverse: '#FFFFFF',
  link: '#4A74F5',

  background: '#FFFFFF',
  backgroundSoft: '#F5F7FB',
  backgroundGradientTop: '#F7F9FF',
  backgroundGradientBottom: '#E8EEFE',
  onboardingGradientTop: '#D6E4FF',
  onboardingGradientBottom: '#FFFFFF',

  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  card: '#FFFFFF',
  tabInactive: '#6B7280',
  overlay: 'rgba(15, 23, 42, 0.35)',
  shadow: '#0F172A',
} as const;

export type ColorToken = keyof typeof colors;
