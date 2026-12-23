export type Ruby = { kind: 'ruby'; text: string; reading: string };
export type Poll = {
  kind: 'poll';
  text: string;
  options: string[];
  selected: string[];
};
export type Review = { kind: 'review'; text: string; rating: number };
export type Feedback = Poll | Review;
export type Entry = Ruby | Feedback;

/**
 * The language a reading gives away. A screen reader then pronounces the word,
 * and the browser picks that language's shape of the characters.
 */
export function rubyLanguage(reading: string): 'ja' | 'zh-TW' | undefined {
  const [first] = reading.match(/[\u3041-\u312f]/) ?? [];
  if (first) return first < '\u3100' ? 'ja' : 'zh-TW';
}

/** One choice per line. A renamed choice must never inherit another choice's vote. */
export function parseOptions(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function validOptions(labels: string[]) {
  return (
    labels.length >= 2 &&
    labels.length <= 12 &&
    new Set(labels).size === labels.length &&
    labels.every(
      (label) =>
        typeof label === 'string' &&
        label.trim() === label &&
        label !== '' &&
        !/[\n\r]/.test(label)
    )
  );
}

/** Also used at the JSON and HTML boundaries. Keep only fields the editor understands. */
export function readFeedback(data: unknown): Feedback | null {
  if (
    !data ||
    typeof data !== 'object' ||
    !('text' in data) ||
    typeof data.text !== 'string' ||
    !data.text.trim() ||
    !('kind' in data)
  )
    return null;
  const text = data.text;
  if (
    data.kind === 'review' &&
    'rating' in data &&
    typeof data.rating === 'number' &&
    Number.isInteger(data.rating) &&
    data.rating >= 0 &&
    data.rating <= 5
  )
    return { kind: 'review', text, rating: data.rating };
  if (
    data.kind !== 'poll' ||
    !('options' in data) ||
    !Array.isArray(data.options) ||
    !validOptions(data.options) ||
    !('selected' in data) ||
    !Array.isArray(data.selected)
  )
    return null;
  const { options, selected } = data;
  return {
    kind: 'poll',
    text,
    options: [...options],
    selected: options.filter((label) => selected.includes(label)),
  };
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

export function feedbackText(item: Feedback): string {
  if (item.kind === 'review')
    return item.rating ? item.rating + '/5 ' + item.text : item.text;
  return [
    item.text,
    ...item.options.map(
      (label) => (item.selected.includes(label) ? '- [x] ' : '- [ ] ') + label
    ),
  ].join('\n');
}
