import type { ReactElement } from 'react';

import { Button, Stack, Surface, Text } from '@/shared/ui';
import type { ButtonProps } from '@/shared/ui';

export interface RoleCardProps {
  readonly description: string;
  readonly actionLabel: string;
  readonly variant?: ButtonProps['variant'];
  readonly onPress: () => void;
}

/** One of the two choices on the home screen: a short explanation and its action. */
export function RoleCard({
  description,
  actionLabel,
  variant = 'primary',
  onPress,
}: RoleCardProps): ReactElement {
  return (
    <Surface>
      <Stack gap="lg">
        <Text color="textSecondary">{description}</Text>
        <Button label={actionLabel} variant={variant} size="large" fullWidth onPress={onPress} />
      </Stack>
    </Surface>
  );
}
