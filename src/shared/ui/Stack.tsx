import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { spacing } from '@/shared/theme';
import type { SpacingToken } from '@/shared/theme';

export type StackDirection = 'row' | 'column';
export type StackAlign = 'start' | 'center' | 'end' | 'stretch';
export type StackJustify = 'start' | 'center' | 'end' | 'between';

export interface StackProps {
  readonly children?: ReactNode;
  readonly direction?: StackDirection;
  readonly gap?: SpacingToken;
  readonly align?: StackAlign;
  readonly justify?: StackJustify;
  readonly flex?: number;
  /** Space between the edge of the stack and its children. */
  readonly padding?: SpacingToken;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

const ALIGN_ITEMS = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
} as const satisfies Record<StackAlign, ViewStyle['alignItems']>;

const JUSTIFY_CONTENT = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
} as const satisfies Record<StackJustify, ViewStyle['justifyContent']>;

/**
 * Lays children out in a row or column. Spacing between them is set once here
 * with `gap`, so children never carry margins of their own.
 */
export function Stack({
  children,
  direction = 'column',
  gap = 'none',
  align,
  justify,
  flex,
  padding,
  style,
  testID,
}: StackProps): ReactElement {
  const layoutStyle: ViewStyle = {
    flexDirection: direction,
    gap: spacing[gap],
    alignItems: align ? ALIGN_ITEMS[align] : undefined,
    justifyContent: justify ? JUSTIFY_CONTENT[justify] : undefined,
    flex,
    padding: padding === undefined ? undefined : spacing[padding],
  };

  return (
    <View style={[layoutStyle, style]} testID={testID}>
      {children}
    </View>
  );
}
