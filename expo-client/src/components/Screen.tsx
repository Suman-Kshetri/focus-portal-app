import { View, ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** A View padded for the notch and home indicator. Use it as the root of every screen. */
export default function Screen({ style, ...props }: ViewProps) {
  const insets = useSafeAreaInsets();
  return <View {...props} style={[{ paddingTop: insets.top, paddingBottom: insets.bottom }, style]} />;
}
