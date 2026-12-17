import type { ReactElement } from 'react';

import { staggerDelay } from '@/features/connection/connection.motion';
import { STRINGS } from '@/shared/constants';
import { Appear, Stack, Surface, Text } from '@/shared/ui';

export interface JoinOptionsProps {
  /** The list of found Hosts, built by the screen. It shows nothing while no search runs. */
  readonly hostList: ReactElement;
  /** The connect form, built by the screen. */
  readonly form: ReactElement;
}

/**
 * The two ways to reach a Host, in the order a user should try them: pick it from
 * the list, or type its details when the list does not show it.
 *
 * The list is not wrapped here. While no search runs it draws nothing, and a
 * wrapper around nothing would still leave a gap above the form.
 */
export function JoinOptions({ hostList, form }: JoinOptionsProps): ReactElement {
  return (
    <Stack gap="xl">
      {hostList}
      <Appear delay={staggerDelay(1)}>
        <Stack gap="md">
          <Text variant="label" color="textSecondary">
            {STRINGS.clientConnect.manualHeading}
          </Text>
          <Surface>{form}</Surface>
        </Stack>
      </Appear>
    </Stack>
  );
}
