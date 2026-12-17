import type { ReactElement } from 'react';

import { STRINGS } from '@/shared/constants';
import { Button, Screen, Stack, Text } from '@/shared/ui';

export interface ErrorFallbackProps {
  readonly onRetry: () => void;
}

/** Shown in place of the app when a component fails to render. */
export function ErrorFallback({ onRetry }: ErrorFallbackProps): ReactElement {
  return (
    <Screen>
      <Stack flex={1} gap="lg" justify="center">
        <Text variant="heading">{STRINGS.errorBoundary.title}</Text>
        <Text color="textSecondary">{STRINGS.errorBoundary.message}</Text>
        <Button label={STRINGS.common.retry} onPress={onRetry} />
      </Stack>
    </Screen>
  );
}
