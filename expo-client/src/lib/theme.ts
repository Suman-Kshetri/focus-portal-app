import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';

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
