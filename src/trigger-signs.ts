/**
 * The key for `/` types `、` while a Chinese input method is on, and `:` comes
 * out as `：`. A Japanese one makes `・` of it, which starts lists there, so
 * `；` opens the menu, as in other editors. Menus take what the key wrote, whatever language the interface
 * has.
 */
const written: Record<string, readonly string[]> = {
  '/': ['、', '／', '；'],
  ':': ['：'],
  '@': ['＠'],
};

const keys = new Map(
  Object.entries(written).flatMap(([key, signs]) =>
    signs.map((sign) => [sign, key])
  )
);

/** Every way to write a trigger, the trigger itself first. */
export const signsOf = (trigger: string): readonly string[] => [
  trigger,
  ...(written[trigger] ?? []),
];

/** The key behind a character: `/` for `、`. */
export const keyOf = (sign: string): string => keys.get(sign) ?? sign;

/**
 * `、`, `；` and `：` belong to nearly every Chinese sentence, so they only open a
 * menu at the start of a line or after a space.
 */
export const isSentenceSign = (sign: string): boolean =>
  keys.has(sign) && sign !== '＠';
