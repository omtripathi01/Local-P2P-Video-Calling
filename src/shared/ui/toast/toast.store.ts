import { create } from 'zustand';

export type ToastTone = 'neutral' | 'success' | 'danger';

export interface Toast {
  /** Changes for every toast, so showing the same message twice restarts the timer. */
  readonly id: number;
  readonly message: string;
  readonly tone: ToastTone;
}

interface ToastStore {
  readonly toast: Toast | null;
  readonly lastId: number;
}

export const useToastStore = create<ToastStore>()(() => ({ toast: null, lastId: 0 }));

export const selectToast = (state: ToastStore): Toast | null => state.toast;

/** Callable from anywhere, including outside React (for example the global error handler). */
export function showToast(message: string, tone: ToastTone = 'neutral'): void {
  useToastStore.setState(state => {
    const id = state.lastId + 1;
    return { toast: { id, message, tone }, lastId: id };
  });
}

export function hideToast(): void {
  useToastStore.setState({ toast: null });
}
