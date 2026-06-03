export const Colors = {
  primary: '#0057FF',
  secondary: '#00C2FF',
  success: '#00C853',
  warning: '#FFB300',
  emergency: '#FF3D00',
  light: {
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    text: '#0F172A',
    textSecondary: '#64748B',
    textMuted: '#94A3B8',
    border: '#E2E8F0',
    card: '#FFFFFF',
    tabBar: '#FFFFFF',
    overlay: 'rgba(15, 23, 42, 0.6)',
  },
  dark: {
    background: '#0F172A',
    surface: '#1E293B',
    surfaceElevated: '#334155',
    text: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    border: '#334155',
    card: '#1E293B',
    tabBar: '#1E293B',
    overlay: 'rgba(0, 0, 0, 0.7)',
  },
} as const;

export type ColorScheme = 'light' | 'dark';

export const getThemeColors = (scheme: ColorScheme) => ({
  ...Colors,
  ...(scheme === 'dark' ? Colors.dark : Colors.light),
  scheme,
});
