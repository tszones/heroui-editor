import { expect, test } from 'bun:test';
import { isMoving } from '../src/motion.ts';

const clock = { currentTime: 0 } as DocumentTimeline;
const lasting = (endTime: number) =>
  ({ getComputedTiming: () => ({ endTime }) }) as AnimationEffect;
const glide: Partial<Animation> = {
  effect: lasting(200),
  playState: 'running',
  timeline: clock,
};
function moving(...animations: Partial<Animation>[]) {
  const root: Partial<HTMLElement> = {
    getAnimations: () => animations as Animation[],
    ownerDocument: { timeline: clock } as Document,
  };
  return isMoving(root as HTMLElement);
}

test('only a glide that will end counts as movement', () => {
  expect(moving(glide)).toBe(true);
  expect(moving({ ...glide, playState: 'finished' })).toBe(false);
  expect(moving({ ...glide, effect: lasting(Number.POSITIVE_INFINITY) })).toBe(
    false
  );
  expect(moving()).toBe(false);
  expect(isMoving(null)).toBe(false);
});

test('the edge shadow of a table follows its scrolling and never counts', () => {
  const scrolling = { currentTime: null } as AnimationTimeline;
  expect(moving({ ...glide, timeline: scrolling })).toBe(false);
});
