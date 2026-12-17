/**
 * Every TanStack Query key. A key typed by hand in two places can drift apart,
 * and a mismatch is a silent cache miss.
 */
export const queryKeys = {
  permissions: {
    media: () => ['permissions', 'media'] as const,
  },
};
