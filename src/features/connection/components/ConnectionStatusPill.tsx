import type { ReactElement } from 'react';

import type { ConnectionStatus } from '@/native';
import { STRINGS } from '@/shared/constants';
import { StatusPill } from '@/shared/ui';
import type { StatusTone } from '@/shared/ui';

export interface ConnectionStatusPillProps {
  readonly status: ConnectionStatus;
}

/**
 * `satisfies Record<ConnectionStatus, ...>` makes these tables complete: a new
 * status without a tone or a label is a compile error here.
 */
const STATUS_TONE = {
  IDLE: 'neutral',
  STARTING: 'warning',
  LISTENING: 'success',
  CONNECTING: 'warning',
  CONNECTED: 'success',
  RECONNECTING: 'warning',
  FAILED: 'danger',
} as const satisfies Record<ConnectionStatus, StatusTone>;

const STATUS_LABEL = {
  IDLE: STRINGS.connectionStatus.idle,
  STARTING: STRINGS.connectionStatus.starting,
  LISTENING: STRINGS.connectionStatus.listening,
  CONNECTING: STRINGS.connectionStatus.connecting,
  CONNECTED: STRINGS.connectionStatus.connected,
  RECONNECTING: STRINGS.connectionStatus.reconnecting,
  FAILED: STRINGS.connectionStatus.failed,
} as const satisfies Record<ConnectionStatus, string>;

/** The connection status as a coloured dot and a word. */
export function ConnectionStatusPill({ status }: ConnectionStatusPillProps): ReactElement {
  return <StatusPill tone={STATUS_TONE[status]} label={STATUS_LABEL[status]} />;
}
