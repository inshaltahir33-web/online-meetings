export const HELLO_KEY = 'hello';
export const HELLO_VALUE = 'db works';

/** Formats the text shown in the Phase 0 smoke-test window. */
export function formatHello(value: string | null): string {
  return value === null ? 'No value stored' : `${HELLO_KEY}: ${value}`;
}
