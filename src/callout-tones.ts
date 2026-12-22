export const calloutTones = [
  'info',
  'success',
  'warning',
  'danger',
  'neutral',
] as const;
export type CalloutTone = (typeof calloutTones)[number];

export function calloutTone(value: unknown): CalloutTone {
  return calloutTones.find((tone) => tone === value) ?? 'info';
}
