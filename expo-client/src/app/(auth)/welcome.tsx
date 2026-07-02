import { useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PrimaryButton from '../../components/PrimaryButton';

const SLIDES = [
  {
    key: 'focus',
    image: require('../../../assets/images/welcome-image-2.png'),
    alt: 'A tablet showing a study dashboard surrounded by books and a graduation cap',
    title: (
      <>
        Shut out the <Text className="text-sky-600 dark:text-sky-200">noise</Text>, stay in the{' '}
        <Text className="text-brand dark:text-brand-light">flow</Text> and get more done with{' '}
        <Text className="text-brand dark:text-brand-soft">Focus Portal</Text>
      </>
    ),
  },
  {
    key: 'learn',
    image: require('../../../assets/images/welcome-image.png'),
    alt: 'Students learning together',
    title: (
      <>
        Ask <Text className="text-sky-600 dark:text-sky-200">questions</Text>, share{' '}
        <Text className="text-brand dark:text-brand-light">answers</Text> and learn together on{' '}
        <Text className="text-brand dark:text-brand-soft">Focus Portal</Text>
      </>
    ),
  },
];

const DOT = 7;
const DOT_ACTIVE = 36;

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const scrollX = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(1)).current;
  const [index, setIndex] = useState(0);

  const isLast = index === SLIDES.length - 1;
  const listRef = useRef<FlatList>(null);

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next === index) return;
    setIndex(next);
    titleOpacity.setValue(0);
    Animated.timing(titleOpacity, { toValue: 1, duration: 250, useNativeDriver: true }).start();
  };

  const goSignIn = () => router.push('/sign-in');

  const onPrimary = () => {
    if (isLast) return goSignIn();
    listRef.current?.scrollToIndex({ index: index + 1, animated: true });
  };

  return (
    <View className="flex-1 bg-hero">
      {/* top bar */}
      <View className="flex-row justify-end px-6" style={{ paddingTop: insets.top + 12 }}>
        {!isLast && (
          <Pressable
            onPress={goSignIn}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Skip introduction"
          >
            <Text className="font-gothic-bold text-base text-white/90">Skip</Text>
          </Pressable>
        )}
      </View>

      {/* illustration pager */}
      <View className="flex-1 justify-center">
        <Animated.FlatList
          ref={listRef as any}
          data={SLIDES}
          keyExtractor={(s) => s.key}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
            useNativeDriver: false,
          })}
          scrollEventThrottle={16}
          onMomentumScrollEnd={onScrollEnd}
          renderItem={({ item }) => (
            <View style={{ width }} className="items-center justify-center px-6">
              {/* soft "spotlight" behind the art */}
              <View className="absolute aspect-square w-[78%] rounded-full bg-white/20" />
              <Image
                source={item.image}
                accessibilityLabel={item.alt}
                resizeMode="contain"
                className="h-full w-full"
              />
            </View>
          )}
        />
      </View>

      {/* bottom sheet */}
      <View
        className="gap-6 rounded-t-[40px] bg-paper px-6 pt-10 dark:bg-ink"
        style={{ paddingBottom: Math.max(insets.bottom, 16) + 12 }}
      >
        <Animated.View style={{ opacity: titleOpacity }}>
          <Text
            accessibilityRole="header"
            className="text-center font-gothic-bold text-[22px] leading-[31px] tracking-wide text-ink dark:text-white"
          >
            {SLIDES[index].title}
          </Text>
        </Animated.View>

        <View className="flex-row items-center justify-center gap-1.5">
          {SLIDES.map((s, i) => {
            const range = [(i - 1) * width, i * width, (i + 1) * width];
            return (
              <Animated.View
                key={s.key}
                className="rounded-full bg-brand-soft"
                style={{
                  height: DOT,
                  width: scrollX.interpolate({
                    inputRange: range,
                    outputRange: [DOT, DOT_ACTIVE, DOT],
                    extrapolate: 'clamp',
                  }),
                  opacity: scrollX.interpolate({
                    inputRange: range,
                    outputRange: [0.35, 1, 0.35],
                    extrapolate: 'clamp',
                  }),
                }}
              />
            );
          })}
        </View>

        <PrimaryButton title={isLast ? 'Get Started' : 'Next'} onPress={onPrimary} />
      </View>
    </View>
  );
}
