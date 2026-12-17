import { motion } from '@/shared/theme';

/**
 * A card gives way only a little under the finger. It is wide, so the normal
 * shrink of a button would look like a jump.
 */
export const CARD_PRESSED_SCALE = 0.98;

/**
 * The delay of an item that enters after `position` other items.
 *
 * Every block of a connection screen uses it, so the blocks arrive one after the
 * other in the same rhythm.
 */
export function staggerDelay(position: number): number {
  return position * motion.staggerStep;
}
