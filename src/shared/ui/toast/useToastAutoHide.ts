import { useEffect } from 'react';

import { APP_CONFIG } from '@/shared/constants';
import { hideToast } from '@/shared/ui/toast/toast.store';
import type { Toast } from '@/shared/ui/toast/toast.store';

/** Hides the current toast after a fixed time. A new toast restarts the timer. */
export function useToastAutoHide(toast: Toast | null): void {
  const toastId = toast?.id;

  useEffect(() => {
    if (toastId === undefined) {
      return undefined;
    }
    const timer = setTimeout(hideToast, APP_CONFIG.toastDurationMs);
    return () => clearTimeout(timer);
  }, [toastId]);
}
