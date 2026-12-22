import { describe, expect, test } from 'bun:test';
import { isComposingKey } from '../src/ime.ts';

describe('IME composition handling', () => {
  test('ignores keys while a composition is active', () => {
    expect(
      isComposingKey({
        nativeEvent: { isComposing: true, keyCode: 13 },
      })
    ).toBe(true);
    expect(
      isComposingKey({
        nativeEvent: { isComposing: true, keyCode: 27 },
      })
    ).toBe(true);
  });

  test('treats keyCode 229 as IME composition even without isComposing', () => {
    expect(
      isComposingKey({
        nativeEvent: { isComposing: false, keyCode: 229 },
        keyCode: 13,
      })
    ).toBe(true);
    expect(isComposingKey({ keyCode: 229 })).toBe(true);
  });

  test('lets ordinary Enter, Escape and other keys through', () => {
    expect(
      isComposingKey({
        nativeEvent: { isComposing: false, keyCode: 13 },
        keyCode: 13,
      })
    ).toBe(false);
    expect(
      isComposingKey({
        nativeEvent: { isComposing: false, keyCode: 27 },
        keyCode: 27,
      })
    ).toBe(false);
    expect(isComposingKey({})).toBe(false);
  });
});
