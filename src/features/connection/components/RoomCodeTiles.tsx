import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { staggerDelay } from '@/features/connection/connection.motion';
import { colors, motion, radius, sizes, spacing } from '@/shared/theme';
import { Appear, Text } from '@/shared/ui';

export interface RoomCodeTilesProps {
  readonly code: string;
}

interface Tile {
  readonly key: string;
  readonly character: string;
  readonly delay: number;
}

/**
 * One tile per character. The position is part of the key, because a code may
 * hold the same character twice.
 */
function toTiles(code: string): readonly Tile[] {
  return Array.from(code, (character, position) => ({
    key: `${position}:${character}`,
    character,
    delay: staggerDelay(position),
  }));
}

/** A screen reader says "A B C" letter by letter, and "ABC" as one unknown word. */
function spellOut(code: string): string {
  return Array.from(code).join(' ');
}

/**
 * The room code, one character per tile. The user reads it out or types it on the
 * other phone, and separate tiles are easier to read than one long word.
 *
 * The tiles enter one after the other, so a new code is noticed. A screen reader
 * gets the whole code as one label and not six separate letters.
 */
export function RoomCodeTiles({ code }: RoomCodeTilesProps): ReactElement {
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={spellOut(code)}
      style={styles.row}
    >
      {toTiles(code).map(tile => (
        <Appear key={tile.key} delay={tile.delay} distance={motion.distance.sm} style={styles.slot}>
          <View style={styles.tile}>
            <Text variant="title">{tile.character}</Text>
          </View>
        </Appear>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  // Every tile gets the same share of the row, so the code fills the card on any phone.
  slot: {
    flex: 1,
  },
  tile: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    minHeight: sizes.controlLg,
  },
});
