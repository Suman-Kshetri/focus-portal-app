import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeColors } from '@/lib/theme';

/** Themed backdrop with soft diagonal light bands, shared by the signed-out screens. */
export default function DarkBackground({ children }: { children: ReactNode }) {
  const colors = useThemeColors();
  return (
    <View className="flex-1 bg-background">
      <LinearGradient
        colors={[colors.background, colors.card, colors.background, colors.card, colors.background]}
        locations={[0, 0.28, 0.48, 0.66, 1]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}
