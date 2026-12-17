import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';
import { Appear, Avatar, LoadingDots, PulseRings, Text } from '@/shared/ui';

export interface RingingLayoutProps {
  readonly title: string;
  readonly subtitle: string;
  /** Shows moving dots under the text: this phone waits for the other one. */
  readonly isWaiting?: boolean;
  /** The buttons at the bottom of the screen. */
  readonly children: ReactNode;
}

/**
 * The layout of a call that rings, on either phone: what is happening at the
 * top, the other phone as a pulsing avatar in the middle, and the answer
 * buttons at the bottom, where a thumb reaches them.
 *
 * The caller sees it on top of their own camera picture, so the text uses the
 * colours made for video. They read just as well on the plain dark screen of
 * the phone that is being called.
 */
export function RingingLayout({
  title,
  subtitle,
  isWaiting = false,
  children,
}: RingingLayoutProps): ReactElement {
  return (
    <View style={styles.layout}>
      <Appear from="top" style={styles.header}>
        <Text variant="title" color="onVideo" align="center" accessibilityRole="header">
          {title}
        </Text>
        <Text color="onVideoMuted" align="center">
          {subtitle}
        </Text>
        {isWaiting ? <LoadingDots color="onVideo" accessibilityLabel={title} /> : null}
      </Appear>
      <View style={styles.hero}>
        <PulseRings size="xl">
          {/* A solid disc behind the avatar, so neither the rings nor a video show through it. */}
          <View style={styles.avatarBacking}>
            <Avatar size="xl" icon="smartphone" />
          </View>
        </PulseRings>
      </View>
      <View style={styles.footer}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  layout: {
    flex: 1,
    gap: spacing.lg,
    padding: spacing.xl,
  },
  header: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xl,
  },
  // On a short screen the middle part gives way first. Only the outer, almost
  // invisible edge of the rings is cut then. The text and the buttons keep their size.
  hero: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarBacking: {
    backgroundColor: colors.background,
    borderRadius: radius.full,
  },
  footer: {
    gap: spacing.xl,
    paddingBottom: spacing.lg,
  },
});
