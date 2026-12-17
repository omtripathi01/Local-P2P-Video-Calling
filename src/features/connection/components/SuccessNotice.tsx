import type { ReactElement } from 'react';
import { Animated } from 'react-native';

import { usePop } from '@/shared/motion';
import { Avatar, Stack, Text } from '@/shared/ui';

export interface SuccessNoticeProps {
  readonly title: string;
  /** What happens next. */
  readonly message?: string;
}

/**
 * The "it worked" state: a green check that pops in, and what it means.
 *
 * The check pops once, when the notice is first shown. That moment is the answer
 * to a wait, so it should be noticed without reading the text.
 */
export function SuccessNotice({ title, message }: SuccessNoticeProps): ReactElement {
  const scale = usePop(title, { onMount: true });
  const popStyle = { transform: [{ scale }] };

  return (
    <Stack gap="sm" align="center">
      <Animated.View style={popStyle}>
        <Avatar icon="check" tone="success" />
      </Animated.View>
      <Text variant="heading" align="center">
        {title}
      </Text>
      {message === undefined ? null : (
        <Text color="textSecondary" align="center">
          {message}
        </Text>
      )}
    </Stack>
  );
}
