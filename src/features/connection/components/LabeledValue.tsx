import type { ReactElement } from 'react';

import { Stack, Text } from '@/shared/ui';

export interface LabeledValueProps {
  readonly label: string;
  readonly value: string;
  /**
   * Shows the value as a code: large, with space between the characters. For the
   * one value the user must read out to someone else.
   */
  readonly emphasis?: boolean;
}

/** A screen reader says "A B C" letter by letter, and "ABC" as one unknown word. */
function spellOut(value: string): string {
  return Array.from(value).join(' ');
}

/** A small caption above a value. The value can be selected, so it can be copied. */
export function LabeledValue({ label, value, emphasis = false }: LabeledValueProps): ReactElement {
  return (
    <Stack gap="xs">
      <Text variant="caption" color="textSecondary">
        {label}
      </Text>
      <Text
        variant={emphasis ? 'code' : 'body'}
        accessibilityLabel={emphasis ? spellOut(value) : undefined}
        selectable
      >
        {value}
      </Text>
    </Stack>
  );
}
