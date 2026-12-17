import { queryOptions } from '@tanstack/react-query';

import { checkMediaPermissions } from '@/features/permissions/permissions.service';
import { MEDIA_PERMISSION_STATUS } from '@/features/permissions/permissions.types';
import type { MediaPermissionStatus } from '@/features/permissions/permissions.types';
import { queryKeys } from '@/shared/constants';

/**
 * The media permission status as a query.
 *
 * It refreshes when the app returns to the foreground, so a change made in the
 * system Settings is picked up without any code on the screen.
 *
 * A check can only say "granted" or "not granted". When the last request said
 * BLOCKED, a later check that says "not granted" must not turn that back into
 * DENIED, or the "Open settings" notice would disappear while it is still needed.
 * So BLOCKED is kept until a check says GRANTED. The stored value is read after
 * the check, because a request may have answered while the check was running.
 *
 * `gcTime: Infinity` keeps the entry while no screen uses it. Otherwise BLOCKED
 * would be forgotten after a few minutes on a screen without this query.
 */
export const mediaPermissionQuery = queryOptions({
  queryKey: queryKeys.permissions.media(),
  gcTime: Infinity,
  queryFn: async ({ client, queryKey }): Promise<MediaPermissionStatus> => {
    const checked = await checkMediaPermissions();
    const stored = client.getQueryData<MediaPermissionStatus>(queryKey);
    const isStillBlocked =
      checked === MEDIA_PERMISSION_STATUS.DENIED && stored === MEDIA_PERMISSION_STATUS.BLOCKED;

    return isStillBlocked ? MEDIA_PERMISSION_STATUS.BLOCKED : checked;
  },
});
