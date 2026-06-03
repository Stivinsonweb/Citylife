import { useMemo } from 'react';
import { Colors, ColorScheme, getShadows, getThemeColors } from '@/theme';
import { useThemeStore } from '@/store';

export const useTheme = () => {
  const colorScheme = useThemeStore((s) => s.colorScheme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const setTheme = useThemeStore((s) => s.setTheme);

  const theme = useMemo(() => {
    const palette = colorScheme === 'dark' ? Colors.dark : Colors.light;
    return {
      colorScheme,
      colors: {
        ...palette,
        primary: Colors.primary,
        secondary: Colors.secondary,
        success: Colors.success,
        warning: Colors.warning,
        emergency: Colors.emergency,
      },
      shadows: getShadows(colorScheme),
    };
  }, [colorScheme]);

  return { ...theme, toggleTheme, setTheme };
};

export const useGreeting = (name?: string) => {
  const hour = new Date().getHours();
  let greeting = 'Buenas noches';
  if (hour < 12) greeting = 'Buenos días';
  else if (hour < 18) greeting = 'Buenas tardes';

  return name ? `${greeting}, ${name.split(' ')[0]}` : greeting;
};
