import type { ReactElement } from 'react';

import { STRINGS } from '@/shared/constants';
import { Button, EmptyState, Screen, Stack } from '@/shared/ui';

export interface ErrorFallbackProps {
  readonly onRetry: () => void;
}

/** Shown in place of the app when a component fails to render. */
export function ErrorFallback({ onRetry }: ErrorFallbackProps): ReactElement {
  return (
    <Screen>
      <Stack flex={1} justify="center">
        <EmptyState
          icon="alert"
          tone="danger"
          title={STRINGS.errorBoundary.title}
          description={STRINGS.errorBoundary.message}
          action={<Button label={STRINGS.common.retry} icon="refresh" onPress={onRetry} />}
        />
      </Stack>
    </Screen>
  );
}
