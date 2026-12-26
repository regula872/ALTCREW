import React from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets, Edge } from 'react-native-safe-area-context';
import { useResponsive, TABLET_MAX_CONTENT_WIDTH, DESKTOP_MAX_CONTENT_WIDTH, clamp } from '../../utils/responsive';
import { spacing } from '../../theme/spacing';

export interface ScreenContainerProps {
  children: React.ReactNode;
  /**
   * Whether to wrap children in a responsive ScrollView. Defaults to true.
   */
  scrollable?: boolean;
  /**
   * Outer container style.
   */
  style?: StyleProp<ViewStyle>;
  /**
   * ScrollView or content wrapper style.
   */
  contentContainerStyle?: StyleProp<ViewStyle>;
  /**
   * Background color of the screen. Defaults to '#08090C'.
   */
  backgroundColor?: string;
  /**
   * Safe area edges to apply padding for. Defaults to all 4 edges.
   */
  edges?: Edge[];
  /**
   * Whether to center content with a max-width on tablet/desktop screens.
   * Defaults to true.
   */
  enableTabletCentering?: boolean;
  /**
   * Maximum width for tablet layout (clamped between 600 and 880). Defaults to 760.
   */
  tabletMaxWidth?: number;
  /**
   * Maximum width for desktop layout (clamped between 960 and 1440). Defaults to 1200.
   */
  desktopMaxWidth?: number;
  /**
   * Whether to enable automatic KeyboardAvoidingView wrapper. Defaults to true.
   */
  keyboardAvoiding?: boolean;
  /**
   * Keyboard vertical offset for iOS. Defaults to 0.
   */
  keyboardOffset?: number;
  /**
   * Bounces behavior for ScrollView. Defaults to false.
   */
  bounces?: boolean;
  /**
   * Shows vertical scroll indicator. Defaults to false.
   */
  showsVerticalScrollIndicator?: boolean;
}

/**
 * Reusable, production-grade Responsive Safe-Area Screen Container.
 * - Dynamically reads safe-area insets at runtime (notch, status bar, home indicator, Android 3-button nav).
 * - Enforces responsive tablet and desktop layout centering on screens >= 600 / 1024 wide.
 * - Prevents keyboard overlapping inputs using platform-optimized KeyboardAvoidingView.
 * - Re-evaluates on device rotation and split-screen resize.
 */
export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  scrollable = false,
  style,
  contentContainerStyle,
  backgroundColor = '#08090C',
  edges = ['top', 'bottom', 'left', 'right'],
  enableTabletCentering = true,
  tabletMaxWidth = TABLET_MAX_CONTENT_WIDTH,
  desktopMaxWidth = DESKTOP_MAX_CONTENT_WIDTH,
  keyboardAvoiding = true,
  keyboardOffset = 0,
  bounces = false,
  showsVerticalScrollIndicator = false,
}) => {
  const insets = useSafeAreaInsets();
  const { width, isTablet, isDesktop, sideMargin } = useResponsive();

  // Compute dynamic safe-area insets at runtime
  const safePaddingTop = edges.includes('top') ? insets.top : 0;
  const safePaddingBottom = edges.includes('bottom') ? insets.bottom : 0;
  const safePaddingLeft = edges.includes('left') ? insets.left : 0;
  const safePaddingRight = edges.includes('right') ? insets.right : 0;

  // Clamped max width for tablet (600 - 880) and desktop mode (960 - 1440)
  const targetMaxWidth = isDesktop
    ? clamp(desktopMaxWidth, 960, 1440)
    : clamp(tabletMaxWidth, 600, 880);
  const shouldCenter = enableTabletCentering && (isTablet || isDesktop);

  const content = (
    <View
      style={[
        scrollable ? styles.scrollWrapper : styles.tabletWrapper,
        shouldCenter && {
          maxWidth: targetMaxWidth,
          alignSelf: 'center',
          width: '100%',
          paddingHorizontal: isDesktop ? 32 : (isTablet ? spacing.sideMarginTablet : sideMargin),
        },
        !shouldCenter && {
          width: '100%',
          paddingHorizontal: sideMargin,
        },
        contentContainerStyle,
      ]}
    >
      {children}
    </View>
  );

  const containerBody = scrollable ? (
    <ScrollView
      contentContainerStyle={[styles.scrollContent]}
      showsVerticalScrollIndicator={showsVerticalScrollIndicator}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      nestedScrollEnabled={true}
      bounces={bounces}
      scrollEventThrottle={16}
    >
      {content}
    </ScrollView>
  ) : (
    <View style={styles.flexOne}>{content}</View>
  );

  const shouldAvoidKeyboard = keyboardAvoiding && Platform.OS !== 'web';

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor,
          paddingTop: safePaddingTop,
          paddingBottom: safePaddingBottom,
          paddingLeft: safePaddingLeft,
          paddingRight: safePaddingRight,
        },
        style,
      ]}
    >
      {shouldAvoidKeyboard ? (
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={keyboardOffset}
        >
          {containerBody}
        </KeyboardAvoidingView>
      ) : (
        containerBody
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  flexOne: {
    flex: 1,
    width: '100%',
  },
  tabletWrapper: {
    flex: 1,
    width: '100%',
  },
  scrollWrapper: {
    flexGrow: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
  },
});
