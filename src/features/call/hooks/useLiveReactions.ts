import {
  removeReaction,
  selectLiveReactions,
  useReactionStore,
} from '@/features/call/store/reaction.store';
import type { LiveReaction } from '@/features/call/store/reaction.store';

export interface LiveReactions {
  /** The emojis that float over the video right now, oldest first. */
  readonly reactions: readonly LiveReaction[];
  /** Call when the animation of one emoji has ended. */
  readonly dismiss: (id: string) => void;
}

/** The floating emojis of the running call, for the layer that draws them. */
export function useLiveReactions(): LiveReactions {
  const reactions = useReactionStore(selectLiveReactions);

  return { reactions, dismiss: removeReaction };
}
