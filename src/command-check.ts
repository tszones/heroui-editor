import type { CommandOptions, TriggerOptions } from './define-command.ts';

// The runtime parser needs none of the reserved keys used at definition time.
const taken = /* @__PURE__ */ reservedKeys();
function reservedKeys() {
  return new Set(
    [
      ...'abcdefhiuvxyz/'.split(''),
      'shift+s',
      'shift+z',
      'shift+arrowup',
      'shift+arrowdown',
      ...[0, 1, 2, 3, 4].map((digit) => `alt+${digit}`),
      'alt+f',
    ].map((keys) => `mod+${keys}`)
  );
}
const browser = /* @__PURE__ */ new Set([
  'mod+n',
  'mod+t',
  'mod+w',
  'mod+shift+n',
]);

export interface Shortcut {
  mod: boolean;
  alt: boolean;
  shift: boolean;
  /** Lowercase, as in `KeyboardEvent.key`. */
  key: string;
}

/** Null for text that is not a shortcut. */
export function parseShortcut(source: string): Shortcut | null {
  const parts = source.toLowerCase().split('+');
  const key = parts.pop() ?? '';
  const held = new Set(parts);
  const known = ['mod', 'alt', 'shift'].filter((name) => held.has(name));
  if (known.length !== parts.length) return null;
  if (!held.has('mod') && !held.has('alt')) return null;
  if (!/^(?:[^\s]|enter|tab|space|arrow(?:up|down|left|right)|f\d+)$/.test(key))
    return null;
  return {
    mod: held.has('mod'),
    alt: held.has('alt'),
    shift: held.has('shift'),
    key,
  };
}

/** One spelling, whatever the order of the parts. */
export function shortcutId({ mod, alt, shift, key }: Shortcut): string {
  return [mod && 'mod', alt && 'alt', shift && 'shift', key]
    .filter(Boolean)
    .join('+');
}

function shortcutProblem(source: string): string | null {
  const shortcut = parseShortcut(source);
  if (!shortcut)
    return `"shortcut" is "${source}". Write it like "Mod+Shift+D" or "Alt+R".`;
  const id = shortcutId(shortcut);
  if (taken.has(id))
    return `the editor already uses the shortcut "${source}". Choose another one, for example with Shift.`;
  if (browser.has(id))
    return `browsers keep the shortcut "${source}" for themselves. Choose another one.`;
  return null;
}

const isEmpty = (label: unknown) =>
  !label || (typeof label === 'object' && !Object.values(label).length);

function commandProblem(options: CommandOptions): string | null {
  const { id, label, icon, run, shortcut, places, accept } = options;
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id))
    return '"id" needs lowercase letters, digits and dashes, for example id: "insert-date".';
  if (isEmpty(label))
    return '"label" is missing. Add the name shown in menus, for example label: "Date".';
  if (!icon)
    return '"icon" is missing. Import one from lucide-react, for example icon: Calendar.';
  if (typeof run !== 'function')
    return '"run" is missing. Add what the command does, for example run: ({ insertText }) => insertText("Hello").';
  const wrong = places?.find(
    (place) => !['menu', 'toolbar', 'selection'].includes(place)
  );
  if (wrong)
    return `"places" has "${wrong}". Use "menu", "toolbar" or "selection".`;
  if (places?.length === 0 && !shortcut && !accept)
    return 'nobody can reach it. Add a "shortcut" or one of the "places".';
  return shortcut ? shortcutProblem(shortcut) : null;
}

function triggerProblem(options: TriggerOptions): string | null {
  const { trigger, label, items } = options;
  if (typeof trigger !== 'string' || !trigger || /\s/.test(trigger))
    return '"trigger" needs characters without spaces, for example trigger: "{{".';
  if (trigger === '/')
    return '"/" opens the slash menu. Use defineCommand to add an item to it.';
  if (isEmpty(label))
    return '"label" is missing. Name the menu for screen readers, for example label: "Variables".';
  if (typeof items !== 'function')
    return '"items" is missing. Return what to offer, for example items: ({ query }) => [].';
  return null;
}

function refuse(name: string, id: unknown, problem: string | null): void {
  if (!problem) return;
  const title = typeof id === 'string' && id ? `${name} "${id}"` : name;
  throw new TypeError(`${title}: ${problem}`);
}

export const checkCommand = (options: CommandOptions): void =>
  refuse('defineCommand', options.id, commandProblem(options));

export const checkTrigger = (options: TriggerOptions): void =>
  refuse('defineTrigger', options.trigger, triggerProblem(options));
