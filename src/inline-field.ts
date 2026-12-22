/**
 * One field with its buttons. On a phone the field takes a row of its own,
 * and fingers get 44 px targets.
 */
export const inlineField = {
  row: 'flex w-full min-w-0 flex-wrap items-center justify-end gap-1.5',
  field: 'min-w-0 flex-1 max-sm:basis-full',
  input:
    'w-full [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:min-h-11',
  button:
    'h-8 rounded-md [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:h-11',
};
