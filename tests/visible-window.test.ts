import { afterEach, expect, test } from 'bun:test';
import { readVisibleWindow } from '../src/visible-window';

const real = globalThis.window;
afterEach(() => {
  Object.assign(globalThis, { window: real });
});

function windowWith(scrollY: number, view: Partial<VisualViewport> | null) {
  Object.assign(globalThis, {
    window: {
      scrollX: 0,
      scrollY,
      innerWidth: 402,
      innerHeight: 714,
      visualViewport: view && { pageLeft: 0, width: 402, ...view },
    },
  });
}

test('Safari on an iPhone counts from the part it pushed up', () => {
  // Measured on iOS 26.5: the keyboard pushed the page up by 46.
  windowWith(46, { offsetTop: 46, pageTop: 46, height: 404 });
  expect(readVisibleWindow()).toEqual({
    top: 0,
    left: 0,
    right: 402,
    bottom: 404,
  });
});

test('Chrome counts from the top of the page behind the keyboard', () => {
  windowWith(100, { offsetTop: 46, pageTop: 146, height: 404 });
  expect(readVisibleWindow()).toMatchObject({ top: 46, bottom: 450 });
});

test('without a visual viewport the whole window counts', () => {
  windowWith(100, null);
  expect(readVisibleWindow()).toMatchObject({ top: 0, bottom: 714 });
});
