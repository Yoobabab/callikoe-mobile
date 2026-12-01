export const colors = {
  background: '#0c0c0f',
  surface: 'rgba(255,255,255,0.06)',
  surfaceBorder: 'rgba(255,255,255,0.09)',
  surfaceSolid: '#17171c',
  text: '#f2f2f5',
  textMuted: '#9a99a3',
  danger: '#ff7d7d',
  ok: '#4fe39a',
  primary: '#d8141c',
  gradient: ['#f26b4f', '#d8141c', '#e0006e'] as const,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  md: 8,
  lg: 12,
  pill: 999,
};

/** Typo Callikoe : Inter pour l'interface, Inter Tight (fine) pour les grands titres et les chiffres */
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  titleLight: 'InterTight_300Light',
  title: 'InterTight_400Regular',
};

export const APP_VERSION = '0.1.0';
