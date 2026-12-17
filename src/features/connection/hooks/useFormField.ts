import { useCallback, useMemo, useState } from 'react';

export interface FormFieldOptions<T> {
  /** Returns the validated value, or null when the text is not valid. */
  readonly parse: (text: string) => T | null;
  readonly errorMessage: string;
  readonly initialValue?: string;
}

export interface FormField<T> {
  /** The text as the user typed it. */
  readonly value: string;
  /** The validated value, or null while the text is not valid. */
  readonly parsed: T | null;
  /** The error to show: null until the user has typed, and null while the text is valid. */
  readonly error: string | null;
  readonly change: (text: string) => void;
}

/**
 * State of one text input that must be validated.
 *
 * The hook is generic: `T` is whatever the parser produces. With `parseIpAddress`
 * the field is a `FormField<IpAddress>`, so the code that reads `parsed` gets a
 * validated address and not a plain string.
 *
 * Pass a `parse` function that is defined once (at module level), not one created
 * during render.
 */
export function useFormField<T>({
  parse,
  errorMessage,
  initialValue = '',
}: FormFieldOptions<T>): FormField<T> {
  const [value, setValue] = useState(initialValue);
  const [isTouched, setIsTouched] = useState(false);

  const change = useCallback((text: string) => {
    setValue(text);
    setIsTouched(true);
  }, []);

  const parsed = useMemo(() => parse(value), [parse, value]);
  const error = isTouched && parsed === null ? errorMessage : null;

  return { value, parsed, error, change };
}
