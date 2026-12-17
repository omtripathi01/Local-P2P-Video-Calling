import type { ReactElement } from 'react';
import { Animated } from 'react-native';

import { STRINGS } from '@/shared/constants';
import { usePop } from '@/shared/motion';
import { motion } from '@/shared/theme';
import { Appear, IconButton } from '@/shared/ui';

export interface ChatSendButtonProps {
  /** True when the typed text is only spaces, or there is no phone to send it to. */
  readonly isDisabled: boolean;
  readonly onPress: () => void;
}

/** The pop plays once, when the button is first shown. Its key never changes. */
const POP_KEY = 'send';

/**
 * The round button that sends the message. The composer shows it only while
 * there is text. It pops in at that moment, so the next step is obvious.
 *
 * The pop starts one frame after the button is drawn. The short fade keeps the
 * button hidden for that frame, so it is never seen at full size before the pop.
 */
export function ChatSendButton({ isDisabled, onPress }: ChatSendButtonProps): ReactElement {
  const scale = usePop(POP_KEY, { onMount: true });
  const popStyle = { transform: [{ scale }] };

  return (
    <Appear from="none" duration={motion.duration.fast}>
      <Animated.View style={popStyle}>
        <IconButton
          icon="send"
          accessibilityLabel={STRINGS.chat.send}
          variant="primary"
          disabled={isDisabled}
          onPress={onPress}
        />
      </Animated.View>
    </Appear>
  );
}
