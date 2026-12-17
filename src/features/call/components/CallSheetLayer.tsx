import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface CallSheetLayerProps {
  /** A sheet that slides up over the call, for example the chat. */
  readonly children: ReactNode;
}

/**
 * The place for a sheet on the call screen.
 *
 * The call screen sits inside the safe area, and a sheet expects a parent that
 * reaches the real edges of the display: it adds the bottom inset itself. This
 * layer grows back out by the size of the insets. Without it the sheet would
 * end above the navigation bar and leave a strip of background under it.
 *
 * The layer itself takes no touches. While no sheet is open, every touch
 * reaches the call controls under it.
 */
export function CallSheetLayer({ children }: CallSheetLayerProps): ReactElement {
  const insets = useSafeAreaInsets();
  const edgeStyle: ViewStyle = {
    bottom: -insets.bottom,
    left: -insets.left,
    right: -insets.right,
    top: -insets.top,
  };

  return (
    <View style={[styles.layer, edgeStyle]} pointerEvents="box-none">
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
  },
});
