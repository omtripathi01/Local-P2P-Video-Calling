import { create } from 'zustand';

import type { Reaction } from '@/native';

/** A reaction that is on screen right now. */
export interface LiveReaction extends Reaction {
  /**
   * Which of a few columns the emoji rises in. Two reactions sent close together
   * get different lanes, so one does not cover the other.
   */
  readonly lane: number;
}

export interface ReactionState {
  /** Oldest first. A reaction is here only while its animation runs. */
  readonly reactions: readonly LiveReaction[];
  /** How many reactions this call has seen. The lane is calculated from it. */
  readonly seenCount: number;
}

export const REACTION_LANE_COUNT = 3;

/**
 * More than this never float at once. The limit protects the frame rate when
 * someone keeps tapping: the oldest emoji makes room for the newest.
 */
const MAX_LIVE_REACTIONS = 12;

const EMPTY_STATE: ReactionState = { reactions: [], seenCount: 0 };

/**
 * The emojis that float over the video at this moment.
 *
 * Unlike the call store this is not a mirror of state in Kotlin. A reaction is an
 * event: Kotlin reports it once, the screen plays it once, and then it is gone.
 * Written by `reaction.sync.ts` (add, clear) and by the overlay (remove).
 */
export const useReactionStore = create<ReactionState>()(() => EMPTY_STATE);

export const selectLiveReactions = (state: ReactionState): readonly LiveReaction[] =>
  state.reactions;

export function addReaction(reaction: Reaction): void {
  useReactionStore.setState(state => {
    // Kotlin sends each reaction once. A repeat would give two items the same key.
    if (state.reactions.some(live => live.id === reaction.id)) {
      return state;
    }
    const live: LiveReaction = { ...reaction, lane: state.seenCount % REACTION_LANE_COUNT };

    return {
      reactions: [...state.reactions, live].slice(-MAX_LIVE_REACTIONS),
      seenCount: state.seenCount + 1,
    };
  });
}

/** Called when the animation of one emoji has ended. */
export function removeReaction(id: string): void {
  useReactionStore.setState(state => ({
    reactions: state.reactions.filter(live => live.id !== id),
  }));
}

/** Called when the call is over. Returning the same state means no component re-renders. */
export function clearReactions(): void {
  useReactionStore.setState(state => (state.seenCount === 0 ? state : EMPTY_STATE));
}
