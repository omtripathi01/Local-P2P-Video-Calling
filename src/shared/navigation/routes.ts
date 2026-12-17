/**
 * Route names, defined once.
 *
 * They live in shared/ because features navigate to each other by name, and a feature
 * may not import from the app layer where the navigator is assembled.
 */
export const ROUTES = {
  HOME: 'Home',
  HOST_LOBBY: 'HostLobby',
  CLIENT_CONNECT: 'ClientConnect',
  CALL: 'Call',
  CHAT: 'Chat',
} as const;

export type RouteName = (typeof ROUTES)[keyof typeof ROUTES];
