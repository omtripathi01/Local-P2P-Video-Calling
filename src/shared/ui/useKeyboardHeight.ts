import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import type { KeyboardEvent } from 'react-native';

/**
 * The height of the on-screen keyboard, or 0 while it is hidden.
 *
 * The app draws edge to edge. In that mode Android does not shrink the window when
 * the keyboard opens, so a screen with inputs has to make room for it itself.
 *
 * The value is the part of the keyboard above the system navigation bar. The bottom
 * safe-area inset covers the bar, so the two can be added.
 */
export function useKeyboardHeight(): number {
  // The keyboard can already be open when a screen mounts.
  const [height, setHeight] = useState(() => Keyboard.metrics()?.height ?? 0);

  useEffect(() => {
    const handleShow = (event: KeyboardEvent): void => setHeight(event.endCoordinates.height);
    const handleHide = (): void => setHeight(0);
    const showSubscription = Keyboard.addListener('keyboardDidShow', handleShow);
    const hideSubscription = Keyboard.addListener('keyboardDidHide', handleHide);

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  return height;
}
