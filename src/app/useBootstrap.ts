import { useEffect } from 'react';

import { bootstrap } from '@/app/bootstrap';

/** Runs `bootstrap` for the lifetime of the root component, and cleans up after it. */
export function useBootstrap(): void {
  useEffect(() => bootstrap(), []);
}
