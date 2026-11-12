// lib/qa-theme.ts — mirrors the variables in global.css
import { useColorScheme } from 'nativewind';

const light = {
  bg: 'hsl(0, 0%, 100%)',
  line: 'hsl(12, 10.8%, 90.1%)',
  text: 'hsl(20.1, 13.8%, 4.1%)',
  dim: 'hsl(17.2, 9.2%, 44.5%)',
  primary: 'hsl(17.2, 13.9%, 10%)',
  onPrimary: 'hsl(30, 24%, 98.1%)',
  up: 'hsl(24.6, 100%, 50%)',
  down: 'hsl(357.2, 100%, 45.3%)',
  accent: 'hsl(15.7, 100%, 39.6%)',
  muted: 'hsl(0, 7.2%, 94.9%)',
};
const dark: typeof light = {
  bg: 'hsl(20.1, 13.8%, 4.1%)',
  line: 'hsl(0, 0%, 15%)',
  text: 'hsl(30, 24%, 98.1%)',
  dim: 'hsl(16, 8.1%, 64.1%)',
  primary: 'hsl(12, 10.8%, 90.1%)',
  onPrimary: 'hsl(17.2, 13.9%, 10%)',
  up: 'hsl(24.6, 100%, 50%)',
  down: 'hsl(358.7, 100%, 69.6%)',
  accent: 'hsl(31.6, 100%, 70.7%)',
  muted: 'hsl(13.3, 11.4%, 15.1%)',
};

export type Theme = typeof light;
export const useTheme = () => (useColorScheme().colorScheme === 'dark' ? dark : light);
