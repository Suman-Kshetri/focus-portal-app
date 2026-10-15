import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DarkBackground from '@/components/DarkBackground';

type Props = {
  title: string;
  subtitle: string;
  header?: ReactNode; // top of the screen, e.g. back button
  logo?: ReactNode; // above the title
  children: ReactNode; // actions below the text
};

export default function AuthScreen({ title, subtitle, header, logo, children }: Props) {
  return (
    <DarkBackground>
      <SafeAreaView style={{ flex: 1 }}>
        {header}
        <View className="flex-1 justify-end px-6 pb-4">
          {logo}
          <Text
            accessibilityRole="header"
            className="text-[42px] leading-[50px] text-foreground"
            style={{ fontFamily: 'Outfit_400Regular' }}
          >
            {title}
          </Text>
          <Text className="mt-4 text-sm leading-5 text-muted-foreground">{subtitle}</Text>
          {children}
        </View>
      </SafeAreaView>
    </DarkBackground>
  );
}
