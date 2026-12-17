import type { ReactElement } from 'react';

import { Stack, Text } from '@/shared/ui';

export interface LabeledValueProps {
  readonly label: string;
  readonly value: string;
  /** Shows the value in large type, for the one value the user must read out. */
  readonly emphasis?: boolean;
}

/** A small caption above a value. The value can be selected, so it can be copied. */
export function LabeledValue({ label, value, emphasis = false }: LabeledValueProps): ReactElement {
  return (
    <Stack gap="xs">
      <Text variant="caption" color="textSecondary">
        {label}
      </Text>
      <Text variant={emphasis ? 'title' : 'body'} selectable>
        {value}
      </Text>
    </Stack>
  );
}
