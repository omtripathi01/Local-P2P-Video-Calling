import { useCallback, useState } from 'react';

import { sendChatMessage, useNativeCommand } from '@/native';

export interface ChatComposerModel {
  /** What the user has typed so far. */
  readonly text: string;
  /** True when there is something to send and a phone to send it to. */
  readonly canSend: boolean;
  readonly changeText: (text: string) => void;
  readonly send: () => void;
}

/**
 * The text the user is writing, and the command that sends it.
 *
 * The typed text is screen-only state, so it lives in `useState`. The sent message
 * is not added to the list here: Kotlin adds it and publishes a snapshot, so the
 * list can never show a message that Kotlin does not have.
 *
 * `isAvailable` is false while there is no second phone in the room. Kotlin would
 * refuse the message then, so it is not sent at all.
 */
export function useChatComposer(isAvailable: boolean): ChatComposerModel {
  const [text, setText] = useState('');
  const { run: runSend } = useNativeCommand(sendChatMessage);
  // Spaces and empty lines around the text are not part of the message.
  const message = text.trim();
  const canSend = isAvailable && message.length > 0;

  const send = useCallback((): void => {
    if (!canSend) {
      return;
    }
    runSend(message);
    // The field is emptied at once, so the next message can be typed without a wait.
    setText('');
  }, [canSend, message, runSend]);

  return { text, canSend, changeText: setText, send };
}
