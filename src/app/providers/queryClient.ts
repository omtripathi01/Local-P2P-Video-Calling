import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { reportError } from '@/app/providers/reportError';

/**
 * The single TanStack Query client of the app.
 *
 * - networkMode 'always': our requests are local calls into native code. They must run
 *   even when the device has no internet access, for example on a hotspot.
 * - retry false: retrying is decided by the native side. A refused command gives the
 *   same refusal again.
 * - Every failure goes through `reportError`, so no caller needs its own try/catch.
 */
export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: error => reportError(error) }),
  mutationCache: new MutationCache({ onError: error => reportError(error) }),
  defaultOptions: {
    queries: { retry: false, networkMode: 'always' },
    mutations: { retry: false, networkMode: 'always' },
  },
});
