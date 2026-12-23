import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { localizedText } from 'heroui-editor/extend';

export type Tone = 'default' | 'accent' | 'success' | 'warning' | 'danger';
export const tones: { id: Tone; name: Record<string, string>; fill: string }[] =
  [
    {
      id: 'default',
      name: { en: 'Gray', 'zh-CN': '灰色' },
      fill: 'bg-muted',
    },
    {
      id: 'accent',
      name: { en: 'Accent', 'zh-CN': '主色' },
      fill: 'bg-accent',
    },
    {
      id: 'success',
      name: { en: 'Green', 'zh-CN': '绿色' },
      fill: 'bg-success',
    },
    {
      id: 'warning',
      name: { en: 'Yellow', 'zh-CN': '黄色' },
      fill: 'bg-warning',
    },
    { id: 'danger', name: { en: 'Red', 'zh-CN': '红色' }, fill: 'bg-danger' },
  ];
export const inks: Record<Tone, string> = {
  default: 'text-muted',
  accent: 'text-accent-soft-foreground',
  success: 'text-success-soft-foreground',
  warning: 'text-warning-soft-foreground',
  danger: 'text-danger-soft-foreground',
};

export function ColorPicker({
  tone,
  lang,
  onChange,
}: {
  tone: Tone;
  lang: string;
  onChange: (tone: Tone) => void;
}) {
  return (
    <ToggleButtonGroup
      className="flex w-full justify-between"
      isDetached
      disallowEmptySelection
      aria-label={localizedText({ en: 'Color', 'zh-CN': '颜色' }, lang)}
      size="sm"
      selectionMode="single"
      selectedKeys={[tone]}
      onSelectionChange={(keys) => {
        const next = tones.find(({ id }) => keys.has(id));
        if (next) onChange(next.id);
      }}
    >
      {tones.map(({ id, name, fill }) => (
        <ToggleButton
          key={id}
          id={id}
          isIconOnly
          variant="ghost"
          aria-label={localizedText(name, lang)}
        >
          <span className={`size-4 rounded-full ${fill}`} />
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
