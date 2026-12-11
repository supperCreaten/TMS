import { useCallback, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  LayoutChangeEvent,
  ListRenderItem,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OnboardingArt } from '../../components/onboarding/OnboardingArt';
import { PrimaryButton } from '../../components/PrimaryButton/PrimaryButton';
import { ONBOARDING_SLIDES, OnboardingSlide } from '../../constants/onboarding';
import { useAppStore } from '../../store/appStore';
import { colors, spacing, typography, s, ms } from '../../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [pageWidth, setPageWidth] = useState(SCREEN_WIDTH);
  const [pageHeight, setPageHeight] = useState(0);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const finish = useCallback(() => {
    void completeOnboarding();
  }, [completeOnboarding]);

  const goTo = useCallback(
    (fromIndex: number) => {
      const isLast = fromIndex >= ONBOARDING_SLIDES.length - 1;
      if (isLast) {
        finish();
        return;
      }
      listRef.current?.scrollToIndex({ index: fromIndex + 1, animated: true });
    },
    [finish],
  );

  const onListLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setPageWidth(width);
    setPageHeight(height);
  }, []);

  const renderItem: ListRenderItem<OnboardingSlide> = useCallback(
    ({ item, index: itemIndex }) => {
      const isLast = itemIndex === ONBOARDING_SLIDES.length - 1;
      return (
        <View
          style={[
            styles.slide,
            {
              width: pageWidth,
              height: pageHeight || undefined,
              paddingBottom: insets.bottom + spacing.xl,
            },
          ]}
        >
          <View style={styles.content}>
            <OnboardingArt variant={item.key} />
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.desc}>{item.description}</Text>
          </View>

          <View style={styles.footer}>
            <View style={styles.dots}>
              {ONBOARDING_SLIDES.map((slide, i) => (
                <View
                  key={slide.key}
                  style={[
                    styles.dot,
                    i === itemIndex ? styles.dotActive : styles.dotInactive,
                  ]}
                />
              ))}
            </View>
            {isLast ? (
              <PrimaryButton title="立即体验" onPress={() => goTo(itemIndex)} />
            ) : (
              <View style={styles.ctaPlaceholder} />
            )}
          </View>
        </View>
      );
    },
    [goTo, insets.bottom, pageHeight, pageWidth],
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<OnboardingSlide> | null | undefined, itemIndex: number) => ({
      length: pageWidth,
      offset: pageWidth * itemIndex,
      index: itemIndex,
    }),
    [pageWidth],
  );

  const onMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      // 仅用于保持滚动对齐；指示点已内嵌在每页中
      void Math.round(e.nativeEvent.contentOffset.x / pageWidth);
    },
    [pageWidth],
  );

  return (
    <LinearGradient
      colors={[colors.onboardingGradientTop, colors.onboardingGradientBottom]}
      style={styles.root}
    >
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable onPress={finish} hitSlop={12}>
          <Text style={styles.skip}>跳过</Text>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={ONBOARDING_SLIDES}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        getItemLayout={getItemLayout}
        onMomentumScrollEnd={onMomentumScrollEnd}
        onLayout={onListLayout}
        initialNumToRender={3}
        windowSize={3}
        style={styles.list}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    alignItems: 'flex-end',
    paddingHorizontal: spacing.xl,
    zIndex: 1,
  },
  skip: {
    fontSize: ms(14),
    color: colors.textMuted,
  },
  list: {
    flex: 1,
  },
  slide: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.lg,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.heading,
    marginTop: spacing.xxl,
    textAlign: 'center',
  },
  desc: {
    ...typography.subtitle,
    marginTop: spacing.md,
    textAlign: 'center',
    maxWidth: s(300),
  },
  footer: {
    gap: spacing.xl,
    paddingTop: spacing.lg,
  },
  /** 占位，避免最后一页出现按钮时整体高度跳动 */
  ctaPlaceholder: {
    height: s(48),
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: s(8),
  },
  dot: {
    width: s(8),
    height: s(8),
    borderRadius: s(4),
  },
  dotActive: {
    backgroundColor: colors.primary,
    width: s(18),
  },
  dotInactive: {
    backgroundColor: '#C9D7F5',
  },
});
