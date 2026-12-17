import type { ReactElement, Ref } from 'react';
import { Animated, StyleSheet, TextInput, View } from 'react-native';
import type { TextInputInstance, TextInputProps } from 'react-native';

import { useFocusProgress } from '@/shared/motion';
import { colors, opacity, radius, sizes, spacing, typography } from '@/shared/theme';
import { Icon } from '@/shared/ui/Icon';
import type { IconName } from '@/shared/ui/Icon';
import { Text } from '@/shared/ui/Text';

/** The `TextInput` props a caller may set. Everything else is decided here. */
type PassThroughProps = Pick<
  TextInputProps,
  | 'placeholder'
  | 'keyboardType'
  | 'autoCapitalize'
  | 'maxLength'
  | 'editable'
  | 'returnKeyType'
  | 'submitBehavior'
  | 'testID'
>;

export interface TextFieldProps extends PassThroughProps {
  readonly label: string;
  readonly value: string;
  readonly onChangeText: (text: string) => void;
  /** Shown under the field. The field is drawn in the error colour while it is set. */
  readonly error?: string | null;
  /** Called when the user presses the action key of the keyboard ("next", "done"). */
  readonly onSubmit?: () => void;
  /** Gives a form the input itself, so it can move the focus to this field. */
  readonly inputRef?: Ref<TextInputInstance>;
  /** Shown inside the field, before the text. */
  readonly icon?: IconName;
}

const BORDER_WIDTH = 1;
const FOCUS_BORDER_WIDTH = 2;

/** A labelled single-line input. The label is always visible, so it also names the field. */
export function TextField({
  label,
  value,
  onChangeText,
  error,
  editable,
  onSubmit,
  inputRef,
  icon,
  ...rest
}: TextFieldProps): ReactElement {
  const hasError = typeof error === 'string' && error.length > 0;
  const focus = useFocusProgress();
  const focusStyle = { opacity: focus.progress };

  return (
    <View style={styles.field}>
      <Text variant="label" color="textSecondary">
        {label}
      </Text>
      <View
        style={[styles.box, hasError && styles.boxError, editable === false && styles.boxDisabled]}
      >
        {icon === undefined ? null : <Icon name={icon} size="sm" color="textSecondary" />}
        <TextInput
          accessibilityLabel={label}
          autoCorrect={false}
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.primary}
          {...rest}
          ref={inputRef}
          editable={editable}
          style={styles.input}
          value={value}
          onBlur={focus.onBlur}
          onChangeText={onChangeText}
          onFocus={focus.onFocus}
          onSubmitEditing={onSubmit}
        />
        {/* A second border on top of the normal one. It fades in while the field has focus. */}
        <Animated.View style={[styles.focusRing, hasError && styles.focusRingError, focusStyle]} />
      </View>
      {hasError ? (
        <Text variant="caption" color="danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
  box: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: BORDER_WIDTH,
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.md,
  },
  boxError: {
    borderColor: colors.danger,
  },
  boxDisabled: {
    opacity: opacity.disabled,
  },
  input: {
    color: colors.textPrimary,
    flex: 1,
    fontSize: typography.body.fontSize,
    minHeight: sizes.touchTarget,
    // Android adds its own padding. The box already has the padding of the design.
    paddingHorizontal: spacing.none,
    paddingVertical: spacing.none,
  },
  focusRing: {
    borderColor: colors.primary,
    borderRadius: radius.md,
    borderWidth: FOCUS_BORDER_WIDTH,
    // Negative offsets put the ring exactly on top of the border of the box.
    bottom: -BORDER_WIDTH,
    left: -BORDER_WIDTH,
    pointerEvents: 'none',
    position: 'absolute',
    right: -BORDER_WIDTH,
    top: -BORDER_WIDTH,
  },
  focusRingError: {
    borderColor: colors.danger,
  },
});
