import { useCallback, useMemo } from 'react';

import type { ConnectFormFields, FormFieldView } from '@/features/connection/connection.types';
import { useFormField } from '@/features/connection/hooks/useFormField';
import type { FormField } from '@/features/connection/hooks/useFormField';
import type { HostTarget } from '@/native';
import { APP_CONFIG, STRINGS } from '@/shared/constants';
import type { RoomId } from '@/shared/types';
import { parseIpAddress, parsePort, parseRoomId } from '@/shared/utils';

const DEFAULT_PORT_TEXT = String(APP_CONFIG.defaultSignalingPort);

/**
 * The address field uses the numeric keyboard. In some languages that keyboard has
 * a comma where others have a dot, so a comma is read as a dot.
 */
const DECIMAL_COMMA = /,/g;

export interface ConnectFormModel {
  readonly fields: ConnectFormFields;
  /** The three validated values, or null while any of them is not valid. */
  readonly target: HostTarget | null;
  /** The validated room code alone, for a join that takes the address from the list of found Hosts. */
  readonly roomId: RoomId | null;
  /** True while nothing is typed in the address field. */
  readonly isIpEmpty: boolean;
  readonly changeIp: (text: string) => void;
  readonly changePort: (text: string) => void;
  readonly changeRoomId: (text: string) => void;
}

function toFieldView<T>(field: FormField<T>): FormFieldView {
  return { value: field.value, error: field.error };
}

/** The form a Client fills in to reach a Host: address, port and room code. */
export function useConnectForm(): ConnectFormModel {
  const ip = useFormField({
    parse: parseIpAddress,
    errorMessage: STRINGS.clientConnect.errors.ip,
  });
  const port = useFormField({
    parse: parsePort,
    errorMessage: STRINGS.clientConnect.errors.port,
    initialValue: DEFAULT_PORT_TEXT,
  });
  const roomId = useFormField({
    parse: parseRoomId,
    errorMessage: STRINGS.clientConnect.errors.roomId,
  });

  const { change: changeIpText } = ip;
  const changeIp = useCallback(
    (text: string) => changeIpText(text.replace(DECIMAL_COMMA, '.')),
    [changeIpText],
  );

  const target = useMemo<HostTarget | null>(() => {
    if (ip.parsed === null || port.parsed === null || roomId.parsed === null) {
      return null;
    }

    return { ip: ip.parsed, port: port.parsed, roomId: roomId.parsed };
  }, [ip.parsed, port.parsed, roomId.parsed]);

  return {
    fields: { ip: toFieldView(ip), port: toFieldView(port), roomId: toFieldView(roomId) },
    target,
    roomId: roomId.parsed,
    isIpEmpty: ip.value.trim().length === 0,
    changeIp,
    changePort: port.change,
    changeRoomId: roomId.change,
  };
}
