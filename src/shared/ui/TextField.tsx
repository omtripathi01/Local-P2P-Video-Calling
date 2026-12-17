import type { ReactElement, Ref } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import type { TextInputInstance, TextInputProps } from 'react-native';

import { colors, opacity, radius, sizes, spacing, typography } from '@/shared/theme';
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
}

const BORDER_WIDTH = 1;

/** A labelled single-line input. The label is always visible, so it also names the field. */
export function TextField({
  label,
  value,
  onChangeText,
  error,
  editable,
  onSubmit,
  inputRef,
  ...rest
}: TextFieldProps): ReactElement {
  const hasError = typeof error === 'string' && error.length > 0;

  return (
    <View style={styles.field}>
      <Text variant="label" color="textSecondary">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        autoCorrect={false}
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.primary}
        {...rest}
        ref={inputRef}
        editable={editable}
        style={[
          styles.input,
          hasError && styles.inputError,
          editable === false && styles.inputDisabled,
        ]}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
      />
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
  input: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderRadius: radius.sm,
    borderWidth: BORDER_WIDTH,
    color: colors.textPrimary,
    fontSize: typography.body.fontSize,
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.md,
  },
  inputError: {
    borderColor: colors.danger,
  },
  inputDisabled: {
    opacity: opacity.disabled,
  },
});
