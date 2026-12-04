import { describe, expect, it } from 'vitest';
import { formatHello, HELLO_KEY, HELLO_VALUE } from './hello';

describe('formatHello', () => {
  it('shows the key and value', () => {
    expect(formatHello(HELLO_VALUE)).toBe(`${HELLO_KEY}: db works`);
  });

  it('handles a missing value', () => {
    expect(formatHello(null)).toBe('No value stored');
  });
});
