import { Easing } from 'react-native';

/**
 * Every number that describes movement, in one place: how long, how far, how
 * springy. Components read these, so the whole app moves with one rhythm.
 *
 * Durations are in milliseconds.
 */
export const motion = {
  duration: {
    /** Feedback to a touch. */
    instant: 90,
    /** A small change of state: a toggle, a badge. */
    fast: 160,
    /** Content that enters or leaves. */
    base: 240,
    /** A large surface: a sheet, a whole panel. */
    slow: 400,
  },
  /** Delay between two items that enter one after the other. */
  staggerStep: 60,
  /** One full pulse of the rings around an avatar. */
  ringPeriod: 1800,
  /** One full cycle of the three loading dots. */
  dotsPeriod: 900,
  /** How long an emoji reaction stays on screen. */
  reactionLife: 2600,
  /** Call controls hide after this time without a touch. */
  controlsAutoHide: 4000,
  /** How far content travels while it enters. */
  distance: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 32,
  },
  scale: {
    /** A control while a finger is on it. */
    pressed: 0.95,
    /** Where a "pop" starts before it springs to full size. */
    popFrom: 0.6,
    /** How far a pulse ring grows before it has faded out. */
    ringMax: 2,
    /** How far the ripple behind a status dot grows. */
    haloMax: 2.5,
  },
  easing: {
    standard: Easing.bezier(0.2, 0, 0, 1),
    /** Fast start, soft landing. For content that arrives. */
    enter: Easing.out(Easing.cubic),
    /** Soft start, fast end. For content that leaves. */
    exit: Easing.in(Easing.cubic),
    linear: Easing.linear,
  },
  spring: {
    /** Stiff and quick: follows the finger. */
    press: { speed: 40, bounciness: 6 },
    /** Playful overshoot: a badge, a toggled icon, an emoji. */
    pop: { speed: 14, bounciness: 12 },
    /** Heavy and calm: a sheet that slides up. No overshoot, so no gap opens under it. */
    sheet: { speed: 16, bounciness: 0 },
  },
} as const;

export type MotionDuration = keyof typeof motion.duration;
