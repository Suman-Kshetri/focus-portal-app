import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

/** Near-black backdrop with soft diagonal light bands, shared by the signed-out screens. */
export default function DarkBackground({ children }: { children: ReactNode }) {
  return (
    <View className="flex-1 bg-black">
      <StatusBar style="light" />
      <LinearGradient
        colors={['#050505', '#1b1b1d', '#070707', '#131315', '#050505']}
        locations={[0, 0.28, 0.48, 0.66, 1]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}
export const BASE_COLOR = '#09090b';
