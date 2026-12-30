import { useCallback, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Href } from 'expo-router';
import { Colors } from '../../constants/Colors';
import { haptic } from '../motion/haptics';
import { useBottomBarHeight } from './useBottomBarHeight';
import Header, { LargeTitle } from './Header';
import { dockInset, Layout, Space, Spacing, useGutter } from './theme';

export interface ScreenProps {
  children?: ReactNode;
  title?: string;
  eyebrow?: string;
  subtitle?: string;
  /**
   * `large` shows a big title that collapses into the top bar (default for tabs).
   * `compact` keeps the title in the top bar. `none` renders no header.
   */
  header?: 'large' | 'compact' | 'none';
  /** Replaces the default large title. */
  hero?: ReactNode;
  /** Marks a bottom-bar destination and leaves room for the bar. */
  tab?: boolean;
  /** `false` hides the back button; a route is the fallback for deep links. */
  back?: boolean | Href;
  onBack?: () => void;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  /** Enables pull to refresh. The spinner stops when the promise settles. */
  onRefresh?: () => unknown;
  /** Set false for fixed layouts such as a web view. */
  scroll?: boolean;
  /** Pinned below the scrolling content. */
  footer?: ReactNode;
  /** Moves content above the keyboard. */
  keyboard?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}

const HEADER_RANGE = 80;

/** Page frame: safe areas, header, scrolling, pull to refresh and a width cap. */
export default function Screen({
  children,
  title,
  eyebrow,
  subtitle,
  hero,
  tab = false,
  header = tab ? 'large' : 'compact',
  back = '/home',
  onBack,
  headerLeft,
  headerRight,
  onRefresh,
  scroll = true,
  footer,
  keyboard = false,
  contentStyle,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const barHeight = useBottomBarHeight();
  const gutter = { paddingHorizontal: useGutter() };
  const scrollY = useSharedValue(0);
  const [refreshing, setRefreshing] = useState(false);
  const onScroll = useAnimatedScrollHandler((e) => {
    // The header only reacts near the top, so deeper scrolling skips the updates.
    scrollY.value = Math.min(HEADER_RANGE, Math.max(-120, e.contentOffset.y));
  });

  const refresh = useCallback(async () => {
    haptic('press');
    setRefreshing(true);
    try {
      await onRefresh?.();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  const bottom = tab ? barHeight : insets.bottom;
  const large = header === 'large' && scroll;

  const body = scroll ? (
    <Animated.ScrollView
      style={styles.fill}
      onScroll={large ? onScroll : undefined}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      contentContainerStyle={[styles.content, gutter, { paddingBottom: (footer ? 0 : bottom) + Space.xxxl }, contentStyle]}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.primary} colors={[Colors.primary]} progressBackgroundColor={Colors.card} />
        ) : undefined
      }
    >
      {hero ? <View style={styles.intro}>{hero}</View> : large && title ? (
        <View style={styles.intro}>
          <LargeTitle title={title} eyebrow={eyebrow} subtitle={subtitle} scrollY={scrollY} />
        </View>
      ) : null}
      {children}
    </Animated.ScrollView>
  ) : (
    <View style={[styles.fill, styles.fixed, { paddingBottom: footer ? 0 : bottom }, contentStyle]}>{children}</View>
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
      {header !== 'none' && (
        <Header title={title} back={back} onBack={onBack} left={headerLeft} right={headerRight} scrollY={large ? scrollY : undefined} />
      )}
      {/* Edge-to-edge Android needs avoidance too. */}
      <KeyboardAvoidingView style={styles.fill} enabled={keyboard} behavior="padding">
        {body}
        {footer && (
          <View style={[styles.footer, { paddingBottom: tab ? bottom + Space.md : dockInset(bottom) }]}>
            <View style={[styles.footerInner, gutter]}>{footer}</View>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  fill: { flex: 1 },
  content: { width: '100%', maxWidth: Layout.maxWidth, alignSelf: 'center', paddingTop: Space.lg, gap: Spacing.section },
  // The page title belongs with the content below it, so it sits closer than sections do.
  intro: { marginBottom: Spacing.title - Spacing.section },
  fixed: { width: '100%', maxWidth: Layout.maxWidth, alignSelf: 'center' },
  footer: { borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background, paddingTop: Space.md },
  footerInner: { width: '100%', maxWidth: Layout.maxWidth, alignSelf: 'center', gap: Spacing.related },
});
