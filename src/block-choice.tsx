import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import type { LucideIcon } from 'lucide-react';
import type { LocalizedText } from './localized-text.ts';
import { useLocalizedText } from './use-localized-text.ts';

export interface BlockChoiceOption<Value extends string> {
  value: Value;
  label: LocalizedText;
  icon: LucideIcon;
}

export interface BlockChoiceProps<Value extends string> {
  /** What is chosen here, for screen readers. */
  label: LocalizedText;
  value: Value;
  options: readonly BlockChoiceOption<Value>[];
  onChange: (value: Value) => void;
}

/** Icon buttons for a `Toolbar`, one of them pressed: a look, an alignment. */
export function BlockChoice<Value extends string>({
  label,
  value,
  options,
  onChange,
}: BlockChoiceProps<Value>) {
  const text = useLocalizedText();
  return (
    <ToggleButtonGroup
      isDetached
      disallowEmptySelection
      aria-label={text(label)}
      size="sm"
      selectionMode="single"
      selectedKeys={[value]}
      onSelectionChange={(keys) => {
        const next = options.find((option) => keys.has(option.value));
        if (next && next.value !== value) onChange(next.value);
      }}
    >
      {options.map(({ value: id, label: name, icon: Icon }) => (
        <ToggleButton
          key={id}
          id={id}
          isIconOnly
          variant="ghost"
          aria-label={text(name)}
          className="[@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:size-11"
        >
          <Icon aria-hidden="true" className="size-4" />
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
