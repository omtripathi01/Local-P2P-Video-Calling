import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { colors, spacing } from '@/shared/theme';
import type { SpacingToken } from '@/shared/theme';

export interface DividerProps {
  /** Space left free at both ends of the line. */
  readonly inset?: SpacingToken;
}

/** A thin line between two groups of content. */
export function Divider({ inset = 'none' }: DividerProps): ReactElement {
  const insetStyle: ViewStyle = { marginHorizontal: spacing[inset] };

  return <View style={[styles.line, insetStyle]} />;
}

const styles = StyleSheet.create({
  line: {
    alignSelf: 'stretch',
    backgroundColor: colors.border,
    height: StyleSheet.hairlineWidth,
  },
});
