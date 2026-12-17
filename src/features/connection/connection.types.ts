/** Types shared by the hooks and components of the connection feature. */

/** One input of a form as a component needs it: the text, and the error to show under it. */
export interface FormFieldView {
  readonly value: string;
  readonly error: string | null;
}

export interface ConnectFormFields {
  readonly ip: FormFieldView;
  readonly port: FormFieldView;
  readonly roomId: FormFieldView;
}
