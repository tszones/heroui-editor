/**
 * The same text for a comparison. An editor turns a bare address into a link,
 * which cuts the text around it, and both show in what it writes.
 */
export const plainOf = (text: string): string =>
  text
    .replace(/\[(https?:\/\/[^\]\s]+)\]\(\1\)/g, '$1')
    .replace(/\\(?=!\[)/g, '');

/** Beyond this many differences the first equal entry is taken instead. */
const mostDifferences = 1200;

/** Walks back through the saved steps and notes the equal entries. */
function walkBack(
  trace: Int32Array[],
  found: number[],
  [x, y]: [number, number],
  offset: number
): void {
  let a = x;
  let b = y;
  for (let step = trace.length - 1; step >= 0; step--) {
    const reach = trace[step];
    const k = a - b;
    const down =
      k === -step ||
      (k !== step && reach[k - 1 + offset] < reach[k + 1 + offset]);
    const from = down ? k + 1 : k - 1;
    const startA = step === 0 ? 0 : reach[from + offset];
    const startB = startA - from;
    while (a > Math.max(startA, 0) && b > Math.max(startB, 0)) {
      a--;
      b--;
      found[b] = a;
    }
    a = startA;
    b = startB;
  }
}

/** The shortest way from one list to the other, after Myers. */
function shortest(a: readonly string[], b: readonly string[]): number[] | null {
  const found = new Array<number>(b.length).fill(-1);
  if (a.length === 0 || b.length === 0) return found;
  const limit = Math.min(a.length + b.length, mostDifferences);
  const offset = limit + 1;
  const reach = new Int32Array(2 * limit + 3);
  const trace: Int32Array[] = [];
  for (let step = 0; step <= limit; step++) {
    trace.push(reach.slice());
    for (let k = -step; k <= step; k += 2) {
      const down =
        k === -step ||
        (k !== step && reach[k - 1 + offset] < reach[k + 1 + offset]);
      let x = down ? reach[k + 1 + offset] : reach[k - 1 + offset] + 1;
      while (x < a.length && x - k < b.length && a[x] === b[x - k]) x++;
      reach[k + offset] = x;
      if (x >= a.length && x - k >= b.length) {
        walkBack(trace, found, [a.length, b.length], offset);
        return found;
      }
    }
  }
  return null;
}

function firstEqual(a: readonly string[], b: readonly string[]): number[] {
  const places = new Map<string, number[]>();
  for (const [index, text] of a.entries())
    places.set(text, [...(places.get(text) ?? []), index]);
  let last = -1;
  return b.map((text) => {
    const next = places.get(text)?.find((index) => index > last);
    if (next === undefined) return -1;
    last = next;
    return next;
  });
}

/** For every entry of `b` the same entry of `a`, in order, or -1. */
export function matchLists(
  a: readonly string[],
  b: readonly string[]
): number[] {
  const most = Math.min(a.length, b.length);
  let start = 0;
  while (start < most && a[start] === b[start]) start++;
  let end = 0;
  while (end < most - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  const inA = a.slice(start, a.length - end);
  const inB = b.slice(start, b.length - end);
  const middle = shortest(inA, inB) ?? firstEqual(inA, inB);
  return b.map((_, index) => {
    if (index < start) return index;
    const fromEnd = b.length - index;
    if (fromEnd <= end) return a.length - fromEnd;
    const match = middle[index - start];
    return match < 0 ? -1 : match + start;
  });
}

const pairsOf = (text: string): Map<string, number> => {
  const pairs = new Map<string, number>();
  const words = text.slice(0, 2000);
  for (let index = 0; index < words.length - 1; index++) {
    const pair = words.slice(index, index + 2);
    pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
  }
  return pairs;
};

/** From 0 to 1: how many pairs of characters two texts share. */
function likeness(a: Map<string, number>, b: Map<string, number>): number {
  let shared = 0;
  let all = 0;
  for (const [pair, count] of a) {
    shared += Math.min(count, b.get(pair) ?? 0);
    all += count;
  }
  for (const count of b.values()) all += count;
  return all === 0 ? 0 : (2 * shared) / all;
}

/** Which old text each new one was made from, in order, or -1. */
function pairAlike(
  before: readonly string[],
  after: readonly string[]
): number[] {
  if (before.length === 1 && after.length === 1) return [0];
  const none = after.map(() => -1);
  if (before.length * after.length > 2500) return none;
  const old = before.map(pairsOf);
  const now = after.map(pairsOf);
  const best = Array.from({ length: before.length + 1 }, () =>
    new Array<number>(after.length + 1).fill(0)
  );
  const score = now.map((text) => old.map((other) => likeness(other, text)));
  for (let i = before.length - 1; i >= 0; i--)
    for (let j = after.length - 1; j >= 0; j--) {
      const both = score[j][i] > 0.4 ? score[j][i] + best[i + 1][j + 1] : 0;
      best[i][j] = Math.max(both, best[i + 1][j], best[i][j + 1]);
    }
  let i = 0;
  return none.map((_, j) => {
    while (i < before.length && best[i][j] > best[i][j + 1]) {
      const at = i++;
      if (best[at][j] !== best[at + 1][j]) return at;
    }
    return -1;
  });
}

/** Like `matches`, and for a changed entry the one it was made from. */
function partnersOf(
  before: readonly string[],
  after: readonly string[],
  matches: readonly number[]
): number[] {
  const partners = [...matches];
  for (let from = 0; from < after.length; from++) {
    if (matches[from] >= 0) continue;
    let to = from;
    while (to < after.length && matches[to] < 0) to++;
    const first = from === 0 ? 0 : matches[from - 1] + 1;
    const end = to === after.length ? before.length : matches[to];
    const pairs = pairAlike(before.slice(first, end), after.slice(from, to));
    for (const [index, pair] of pairs.entries())
      if (pair >= 0) partners[from + index] = first + pair;
    from = to;
  }
  return partners;
}

export interface Origin {
  /** The entry it comes from, or -1. */
  from: number;
  isSame: boolean;
}

/** Where each entry of `after` comes from, also when it moved or changed. */
export function originsOf(
  before: readonly string[],
  after: readonly string[]
): Origin[] {
  const matches = matchLists(before, after);
  const taken = new Set(matches);
  const free = new Map<string, number>();
  for (const [index, text] of before.entries())
    if (!taken.has(index)) free.set(text, index);
  const moved = after.map((text, index) => {
    const from = matches[index] < 0 ? free.get(text) : undefined;
    if (from !== undefined) free.delete(text);
    return from ?? -1;
  });
  const gone = new Set(moved);
  return partnersOf(before, after, matches).map((partner, index) => {
    const same = Math.max(matches[index], moved[index]);
    if (same >= 0) return { from: same, isSame: true };
    return { from: gone.has(partner) ? -1 : partner, isSame: false };
  });
}
