import type { ReactElement } from 'react';

import { STRINGS } from '@/shared/constants';
import { Stack, Text } from '@/shared/ui';

export interface JoinOptionsProps {
  /** The list of found Hosts, built by the screen. */
  readonly hostList: ReactElement;
  /** The connect form, built by the screen. */
  readonly form: ReactElement;
}

/**
 * The two ways to reach a Host, in the order a user should try them: pick it from
 * the list, or type its details when the list does not show it.
 */
export function JoinOptions({ hostList, form }: JoinOptionsProps): ReactElement {
  return (
    <Stack gap="xl">
      {hostList}
      <Stack gap="md">
        <Text variant="label" color="textSecondary">
          {STRINGS.clientConnect.manualHeading}
        </Text>
        {form}
      </Stack>
    </Stack>
  );
}
