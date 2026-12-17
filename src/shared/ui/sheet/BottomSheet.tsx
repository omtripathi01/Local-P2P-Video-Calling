import { useEffect, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import {
  Animated,
  BackHandler,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import type { ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, elevation, radius, sizes, spacing } from '@/shared/theme';
import { useSheetMotion } from '@/shared/ui/sheet/useSheetMotion';
import { useKeyboardHeight } from '@/shared/ui/useKeyboardHeight';

export interface BottomSheetProps {
  readonly visible: boolean;
  /** Called by a tap outside, the back button, or a pull down on the handle. */
  readonly onClose: () => void;
  readonly children: ReactNode;
  /** The part of the screen height the sheet takes, from 0 to 1. */
  readonly heightRatio?: number;
  /** Read by a screen reader for the dimmed area that closes the sheet. */
  readonly closeLabel?: string;
  readonly testID?: string;
}

const DEFAULT_HEIGHT_RATIO = 0.6;

/** The hardware back button closes the sheet first, before it leaves the screen. */
function useBackToClose(visible: boolean, onClose: () => void): void {
  const latestOnClose = useRef(onClose);
  useEffect(() => {
    latestOnClose.current = onClose;
  });

  useEffect(() => {
    if (!visible) {
      return undefined;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      latestOnClose.current();
      // "true" tells Android that the press is used up.
      return true;
    });

    return () => subscription.remove();
  }, [visible]);
}

/**
 * A panel that slides up from the bottom of the screen it is placed in.
 *
 * It is drawn inside the screen, not in a separate window, so the video keeps
 * playing behind it. Place it as the last child of a view that fills the screen.
 * It adds the bottom safe area itself and moves up above the keyboard.
 */
export function BottomSheet({
  visible,
  onClose,
  children,
  heightRatio = DEFAULT_HEIGHT_RATIO,
  closeLabel,
  testID,
}: BottomSheetProps): ReactElement | null {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  // With the keyboard open there is less room. The sheet never grows past the top.
  const freeHeight = window.height - insets.top - keyboardHeight;
  const height = Math.min(window.height * heightRatio, freeHeight);
  const sheet = useSheetMotion({ visible, height, onClose });
  useBackToClose(visible, onClose);

  if (!sheet.isMounted) {
    return null;
  }
  const liftStyle: ViewStyle = { paddingBottom: keyboardHeight };
  const sizeStyle: ViewStyle = { height, paddingBottom: insets.bottom };

  return (
    <View
      // On its way out the sheet lets touches through to the screen below.
      pointerEvents={visible ? 'box-none' : 'none'}
      style={[StyleSheet.absoluteFill, styles.container, liftStyle]}
      testID={testID}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, sheet.scrimStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
      </Animated.View>
      <Animated.View style={[styles.sheet, sizeStyle, sheet.sheetStyle]}>
        <View style={styles.handleArea} {...sheet.dragHandlers}>
          <View style={styles.handle} />
        </View>
        <View style={styles.body}>{children}</View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    // Above every sibling, also above one that has its own elevation.
    elevation: elevation.overlay,
    justifyContent: 'flex-end',
  },
  scrim: {
    backgroundColor: colors.scrim,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  handleArea: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  handle: {
    backgroundColor: colors.borderStrong,
    borderRadius: radius.pill,
    height: sizes.sheetHandleHeight,
    width: sizes.sheetHandleWidth,
  },
  body: {
    flex: 1,
  },
});
