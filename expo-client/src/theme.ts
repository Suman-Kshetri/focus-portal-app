import { ViewStyle } from 'react-native';
import { useColorScheme } from 'nativewind';

// Only values that can't be Tailwind classes live here (icon colours, spinners, shadows).
// Everything else is styled with className; the palette is in tailwind.config.js.
export const palette = {
  light: { text: '#121111', muted: '#6b7280' },
  dark: { text: '#ffffff', muted: '#9a9a9a' },
} as const;

export function useTheme() {
  const { colorScheme } = useColorScheme();
  return palette[colorScheme === 'dark' ? 'dark' : 'light'];
}

export const glow: ViewStyle = {
  shadowColor: '#3d9bff',
  shadowOpacity: 0.5,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 0 },
  elevation: 4,
};
