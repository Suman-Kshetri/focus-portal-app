import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useColorScheme } from 'nativewind';

const OPTIONS = ['light', 'dark', 'system'] as const;
type Option = (typeof OPTIONS)[number];

/** Light / Dark / System switch. Not persisted yet, so it resets to System on restart. */
export default function ThemeToggle() {
  const { setColorScheme } = useColorScheme();
  const [selected, setSelected] = useState<Option>('system');

  const choose = (option: Option) => {
    setSelected(option);
    setColorScheme(option);
  };

  return (
    <View className="flex-row rounded-full bg-neutral-200 p-1 dark:bg-surface">
      {OPTIONS.map((option) => (
        <Pressable
          key={option}
          onPress={() => choose(option)}
          accessibilityRole="button"
          accessibilityState={{ selected: selected === option }}
          className={`flex-1 items-center rounded-full py-2 ${selected === option ? 'bg-brand' : ''}`}
        >
          <Text
            className={`font-mulish-bold text-sm capitalize ${selected === option ? 'text-white' : 'text-neutral-600 dark:text-neutral-300'}`}
          >
            {option}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
