import { useCallback, useRef } from 'react';
import type { RefObject } from 'react';
import type { TextInputInstance } from 'react-native';

export interface FieldFocusChain {
  /** Give these to the second and the third field of the form. */
  readonly secondInput: RefObject<TextInputInstance | null>;
  readonly thirdInput: RefObject<TextInputInstance | null>;
  readonly focusSecond: () => void;
  readonly focusThird: () => void;
}

/**
 * Lets the action key of the keyboard ("next") walk through the fields of a form
 * with three inputs. The user can then fill in the whole form without closing the
 * keyboard and without reaching for a field that the keyboard covers.
 */
export function useFieldFocusChain(): FieldFocusChain {
  const secondInput = useRef<TextInputInstance>(null);
  const thirdInput = useRef<TextInputInstance>(null);

  const focusSecond = useCallback(() => secondInput.current?.focus(), []);
  const focusThird = useCallback(() => thirdInput.current?.focus(), []);

  return { secondInput, thirdInput, focusSecond, focusThird };
}
