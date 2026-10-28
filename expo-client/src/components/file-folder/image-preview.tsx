import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const MAX_SCALE = 5;

/** Pinch to zoom, drag to pan, double tap to zoom in or reset. */
export function ImagePreview({ url }: { url: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const width = useSharedValue(0);
  const height = useSharedValue(0);

  const reset = () => {
    'worklet';
    scale.value = withTiming(1);
    x.value = withTiming(0);
    y.value = withTiming(0);
  };

  // Keeps the zoomed image from being dragged off the screen.
  const clamp = (value: number, size: number) => {
    'worklet';
    const limit = (size * (scale.value - 1)) / 2;
    return Math.min(limit, Math.max(-limit, value));
  };

  const pinch = Gesture.Pinch()
    .onStart(() => {
      startScale.value = scale.value;
    })
    .onUpdate((event) => {
      scale.value = Math.min(MAX_SCALE, Math.max(1, startScale.value * event.scale));
      x.value = clamp(x.value, width.value);
      y.value = clamp(y.value, height.value);
    });

  const pan = Gesture.Pan()
    .averageTouches(true)
    .onStart(() => {
      startX.value = x.value;
      startY.value = y.value;
    })
    .onUpdate((event) => {
      x.value = clamp(startX.value + event.translationX, width.value);
      y.value = clamp(startY.value + event.translationY, height.value);
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1) reset();
      else scale.value = withTiming(2.5);
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    <GestureHandlerRootView style={styles.fill}>
      <GestureDetector gesture={Gesture.Race(doubleTap, Gesture.Simultaneous(pinch, pan))}>
        <View
          style={styles.clip}
          onLayout={({ nativeEvent }) => {
            width.value = nativeEvent.layout.width;
            height.value = nativeEvent.layout.height;
          }}
        >
          <Animated.View style={[styles.fill, style]}>
            <Image
              source={{ uri: url }}
              style={styles.fill}
              contentFit="contain"
              onLoad={() => setState('ready')}
              onError={() => setState('failed')}
            />
          </Animated.View>
        </View>
      </GestureDetector>
      {state !== 'ready' && (
        <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
          {state === 'loading' ? (
            <ActivityIndicator />
          ) : (
            <Text className="text-muted-foreground">Could not load this image.</Text>
          )}
        </View>
      )}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  clip: { flex: 1, overflow: 'hidden' },
});
