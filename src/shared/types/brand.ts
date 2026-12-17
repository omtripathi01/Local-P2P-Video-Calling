declare const brand: unique symbol;

/**
 * A plain T at runtime that the compiler treats as a distinct type.
 * Only a parser function should produce a branded value, so holding one
 * proves the value was validated.
 */
export type Brand<T, Name extends string> = T & { readonly [brand]: Name };
