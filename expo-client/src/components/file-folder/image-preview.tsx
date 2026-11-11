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
  const imageWidth = useSharedValue(0);
  const imageHeight = useSharedValue(0);

  const reset = () => {
    'worklet';
    scale.value = withTiming(1);
    x.value = withTiming(0);
    y.value = withTiming(0);
  };

  // Keeps the zoomed image within the fitted image bounds on each axis.
  const clampAxis = (
    value: number,
    viewport: number,
    otherViewport: number,
    natural: number,
    otherNatural: number,
  ) => {
    'worklet';
    if (!viewport || !otherViewport || !natural || !otherNatural) return 0;
    const fit = Math.min(viewport / natural, otherViewport / otherNatural);
    const limit = Math.max(0, (natural * fit * scale.value - viewport) / 2);
    return Math.min(limit, Math.max(-limit, value));
  };

  const pinch = Gesture.Pinch()
    .onStart(() => {
      startScale.value = scale.value;
    })
    .onUpdate((event) => {
      scale.value = Math.min(MAX_SCALE, Math.max(1, startScale.value * event.scale));
      x.value = clampAxis(
        x.value,
        width.value,
        height.value,
        imageWidth.value,
        imageHeight.value,
      );
      y.value = clampAxis(
        y.value,
        height.value,
        width.value,
        imageHeight.value,
        imageWidth.value,
      );
    })
    .onEnd(() => {
      x.value = withTiming(
        clampAxis(x.value, width.value, height.value, imageWidth.value, imageHeight.value),
      );
      y.value = withTiming(
        clampAxis(y.value, height.value, width.value, imageHeight.value, imageWidth.value),
      );
    });

  const pan = Gesture.Pan()
    .averageTouches(true)
    .onStart(() => {
      startX.value = x.value;
      startY.value = y.value;
    })
    .onUpdate((event) => {
      x.value = clampAxis(
        startX.value + event.translationX,
        width.value,
        height.value,
        imageWidth.value,
        imageHeight.value,
      );
      y.value = clampAxis(
        startY.value + event.translationY,
        height.value,
        width.value,
        imageHeight.value,
        imageWidth.value,
      );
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
            x.value = clampAxis(
              x.value,
              width.value,
              height.value,
              imageWidth.value,
              imageHeight.value,
            );
            y.value = clampAxis(
              y.value,
              height.value,
              width.value,
              imageHeight.value,
              imageWidth.value,
            );
          }}
        >
          <Animated.View style={[styles.fill, style]}>
            <Image
              source={{ uri: url }}
              style={styles.fill}
              contentFit="contain"
              onLoad={({ source }) => {
                imageWidth.value = source.width;
                imageHeight.value = source.height;
                setState('ready');
              }}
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
