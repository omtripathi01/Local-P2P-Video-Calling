import type { ReactElement, ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '@/shared/theme';

export interface ScreenProps {
  readonly children: ReactNode;
  readonly padded?: boolean;
  readonly scroll?: boolean;
  readonly testID?: string;
}

/**
 * The root of every screen: background, safe areas and standard padding.
 * The app draws edge to edge, so the insets are applied here, in one place.
 */
export function Screen({
  children,
  padded = true,
  scroll = false,
  testID,
}: ScreenProps): ReactElement {
  const insets = useSafeAreaInsets();
  const insetStyle: ViewStyle = {
    paddingTop: insets.top,
    paddingBottom: insets.bottom,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };
  const paddingStyle = padded ? styles.padded : undefined;

  return (
    <View style={[styles.root, insetStyle]} testID={testID}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.scrollContent, paddingStyle]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, paddingStyle]}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  padded: {
    padding: spacing.lg,
  },
});
