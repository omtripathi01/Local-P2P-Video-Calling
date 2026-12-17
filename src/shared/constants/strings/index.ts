import { APP_STRINGS } from '@/shared/constants/strings/app';
import { CALL_STRINGS } from '@/shared/constants/strings/call';
import { CHAT_STRINGS } from '@/shared/constants/strings/chat';
import { CLIENT_CONNECT_STRINGS } from '@/shared/constants/strings/clientConnect';
import { COMMON_STRINGS } from '@/shared/constants/strings/common';
import { CONNECTION_STATUS_STRINGS } from '@/shared/constants/strings/connectionStatus';
import { ERROR_BOUNDARY_STRINGS } from '@/shared/constants/strings/errorBoundary';
import { HOME_STRINGS } from '@/shared/constants/strings/home';
import { HOST_LOBBY_STRINGS } from '@/shared/constants/strings/hostLobby';
import { PERMISSIONS_STRINGS } from '@/shared/constants/strings/permissions';

/**
 * Every piece of user-facing text, grouped by area. Each area has its own file in
 * this folder. Changing wording or translating the app touches this folder only.
 */
export const STRINGS = {
  app: APP_STRINGS,
  home: HOME_STRINGS,
  hostLobby: HOST_LOBBY_STRINGS,
  clientConnect: CLIENT_CONNECT_STRINGS,
  connectionStatus: CONNECTION_STATUS_STRINGS,
  call: CALL_STRINGS,
  permissions: PERMISSIONS_STRINGS,
  common: COMMON_STRINGS,
  errorBoundary: ERROR_BOUNDARY_STRINGS,
  chat: CHAT_STRINGS,
} as const;
