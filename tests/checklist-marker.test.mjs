import { expect, test } from 'bun:test';
import { assertChecklistItem } from './e2e/checklist-support.mjs';

function marker(touchTarget) {
  const item = {
    touchTarget,
    checked: 'true',
    role: 'checkbox',
    itemRole: null,
    tabIndex: '-1',
    itemTabIndex: '-1',
    overlayMarked: 'true',
    textDecoration: 'line-through',
    rect: { x: 20, y: 100 },
    paddingTop: touchTarget ? '8px' : '0px',
    paddingBottom: touchTarget ? '8px' : '0px',
    before: {
      width: touchTarget ? '44px' : '18px',
      height: touchTarget ? '44px' : '18px',
      visibility: touchTarget ? 'visible' : 'hidden',
      opacity: touchTarget ? '0' : '1',
      pointerEvents: 'auto',
      content: '""',
    },
    after: { content: '""', visibility: 'hidden' },
  };
  const visual = {
    hasCheckbox: true,
    hasIndicator: true,
    hasCheckmark: true,
    ariaHidden: 'true',
    selected: 'true',
    state: 'checked',
    rect: { x: 21, y: touchTarget ? 114 : 106 },
    controlRect: { width: 16, height: 16 },
  };
  return {
    item,
    visual,
    check: () => assertChecklistItem(item, visual, 0, 'example'),
  };
}

test('desktop keeps the hidden 18px fallback and the original offset', () => {
  const { item, visual, check } = marker(false);
  check();
  item.before.visibility = 'visible';
  expect(check).toThrow(/CSS fallback/);
  item.before.visibility = 'hidden';
  item.before.width = '44px';
  expect(check).toThrow(/CSS fallback/);
  item.before.width = '18px';
  visual.rect.y = 114;
  expect(check).toThrow(/aligned with marker/);
});

test('the touch target expands while the visible control stays 16px', () => {
  const { item, visual, check } = marker(true);
  check();
  visual.controlRect.width = 44;
  expect(check).toThrow(/control size/);
  visual.controlRect.width = 16;
  item.after.visibility = 'visible';
  expect(check).toThrow(/CSS fallback/);
  item.after.visibility = 'hidden';
  visual.rect.y = 106;
  expect(check).toThrow(/aligned with marker/);
});

test('touch rejects a missing, undersized, visible or unreachable hit area', () => {
  for (const bad of [
    { width: '18px' },
    { height: '18px' },
    { visibility: 'hidden' },
    { opacity: '1' },
    { pointerEvents: 'none' },
    { content: 'none' },
  ]) {
    const { item, check } = marker(true);
    Object.assign(item.before, bad);
    expect(check).toThrow(/CSS fallback/);
  }
});

test('an incorrect layout cannot select its own expected dimensions', () => {
  for (const touch of [true, false]) {
    const { item, check } = marker(touch);
    item.touchTarget = !touch;
    expect(check).toThrow();
  }
  const { item, check } = marker(true);
  item.paddingTop = '0px';
  expect(check).toThrow(/CSS fallback/);
  const desktop = marker(false);
  delete desktop.item.touchTarget;
  expect(desktop.check).toThrow(/missing input media/);
});
