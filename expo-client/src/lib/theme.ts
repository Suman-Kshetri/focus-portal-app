import { DarkTheme, DefaultTheme, type Theme } from 'expo-router/react-navigation';
import { useColorScheme } from 'nativewind';

export const NAV_THEME: Record<'light' | 'dark', Theme> = {
  light: {
    ...DefaultTheme,
    colors: {
      background: '#ffffff',
      border: '#e8e4e3',
      card: '#ffffff',
      notification: '#e7000b',
      primary: '#1d1816',
      text: '#0c0a09',
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      background: '#0c0a09',
      border: '#262322',
      card: '#1d1816',
      notification: '#ff6467',
      primary: '#e8e4e3',
      text: '#fbfaf9',
    },
  },
};

export const COLORS = {
  light: {
    background: '#ffffff',
    foreground: '#0c0a09',
    card: '#ffffff',
    primary: '#1d1816',
    mutedForeground: '#7c6d67',
    border: '#e8e4e3',
  },
  dark: {
    background: '#0c0a09',
    foreground: '#fbfaf9',
    card: '#1d1816',
    primary: '#e8e4e3',
    mutedForeground: '#aba09c',
    border: '#262322',
  },
} as const;

export function useThemeColors() {
  const { colorScheme } = useColorScheme();
  return COLORS[colorScheme === 'dark' ? 'dark' : 'light'];
}
