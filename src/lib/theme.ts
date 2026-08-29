import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';

// Colors mirror global.css variables exactly
export const THEME = {
  light: {
    background: 'hsl(30 33% 97%)',
    foreground: 'hsl(340 14% 20%)',
    card: 'hsl(0 0% 100%)',
    cardForeground: 'hsl(340 14% 20%)',
    popover: 'hsl(0 0% 100%)',
    popoverForeground: 'hsl(340 14% 20%)',
    primary: 'hsl(342 42% 52%)',
    primaryForeground: 'hsl(0 0% 100%)',
    secondary: 'hsl(30 30% 93%)',
    secondaryForeground: 'hsl(342 42% 40%)',
    muted: 'hsl(340 16% 94%)',
    mutedForeground: 'hsl(340 10% 44%)',
    accent: 'hsl(18 72% 62%)',
    accentForeground: 'hsl(0 0% 100%)',
    destructive: 'hsl(350 62% 55%)',
    destructiveForeground: 'hsl(0 0% 100%)',
    border: 'hsl(340 16% 90%)',
    input: 'hsl(340 16% 90%)',
    ring: 'hsl(342 42% 52%)',
    radius: '0.75rem',
  },
  dark: {
    background: 'hsl(340 14% 10%)',
    foreground: 'hsl(30 20% 95%)',
    card: 'hsl(340 12% 14%)',
    cardForeground: 'hsl(30 20% 95%)',
    popover: 'hsl(340 12% 14%)',
    popoverForeground: 'hsl(30 20% 95%)',
    primary: 'hsl(342 45% 62%)',
    primaryForeground: 'hsl(340 14% 12%)',
    secondary: 'hsl(340 12% 18%)',
    secondaryForeground: 'hsl(30 20% 95%)',
    muted: 'hsl(340 12% 18%)',
    mutedForeground: 'hsl(340 10% 66%)',
    accent: 'hsl(18 60% 58%)',
    accentForeground: 'hsl(0 0% 100%)',
    destructive: 'hsl(350 55% 50%)',
    destructiveForeground: 'hsl(0 0% 100%)',
    border: 'hsl(340 12% 22%)',
    input: 'hsl(340 12% 22%)',
    ring: 'hsl(342 45% 62%)',
    radius: '0.75rem',
  },
};

export const NAV_THEME: Record<'light' | 'dark', Theme> = {
  light: {
    ...DefaultTheme,
    colors: {
      background: THEME.light.background,
      border: THEME.light.border,
      card: THEME.light.card,
      notification: THEME.light.destructive,
      primary: THEME.light.primary,
      text: THEME.light.foreground,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      background: THEME.dark.background,
      border: THEME.dark.border,
      card: THEME.dark.card,
      notification: THEME.dark.destructive,
      primary: THEME.dark.primary,
      text: THEME.dark.foreground,
    },
  },
};
