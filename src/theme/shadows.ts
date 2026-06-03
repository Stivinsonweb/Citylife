import { ColorScheme } from './colors';

export const getShadows = (scheme: ColorScheme) => {
  const shadowColor = scheme === 'dark' ? '#000000' : '#0F172A';

  return {
    sm: {
      shadowColor,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: scheme === 'dark' ? 0.3 : 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    md: {
      shadowColor,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: scheme === 'dark' ? 0.35 : 0.08,
      shadowRadius: 16,
      elevation: 4,
    },
    lg: {
      shadowColor,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: scheme === 'dark' ? 0.4 : 0.12,
      shadowRadius: 24,
      elevation: 8,
    },
    glow: {
      shadowColor: '#0057FF',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 16,
      elevation: 6,
    },
  } as const;
};
