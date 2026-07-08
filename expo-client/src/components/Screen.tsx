import { View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cn } from '@/lib/utils';

export function Screen({ className, children, ...props }: ViewProps) {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className={cn('flex-1 px-6', className)} {...props}>
        {children}
      </View>
    </SafeAreaView>
  );
}
