/** Playground links shared before a setting was renamed keep working. */
const renamed: Readonly<Record<string, string>> = {
  floatingToolbar: 'selectionToolbar',
  floatingToolbarVariant: 'selectionToolbarVariant',
};

export const currentSetting = (name: string): string => renamed[name] ?? name;

export function currentSettings(
  value: Record<string, unknown>
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(value).map(([name, setting]) => [
      currentSetting(name),
      setting,
    ])
  );
}
