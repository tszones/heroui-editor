import type { Poll } from './annotations.ts';

/** One choice per line. A renamed choice must never inherit another choice's vote. */
export function parseOptions(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function toggleVote(poll: Poll, label: string): Poll {
  if (!poll.options.includes(label)) return poll;
  const selected = poll.options.filter((option) =>
    option === label
      ? !poll.selected.includes(option)
      : poll.selected.includes(option)
  );
  return { ...poll, selected };
}
