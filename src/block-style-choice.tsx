import { ToggleButton, ToggleButtonGroup } from '@heroui/react';

export interface BlockStyleChoiceOption {
  id: string;
  label: string;
}

/** A row of choices for a style's own controls in the panel. */
export function BlockStyleChoice({
  label,
  options,
  value,
  onChange,
}: {
  /** Name of the group for assistive technology. */
  label: string;
  options: readonly BlockStyleChoiceOption[];
  value: string | undefined;
  onChange: (id: string) => void;
}) {
  return (
    <ToggleButtonGroup
      isDetached
      size="sm"
      aria-label={label}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={value === undefined ? [] : [value]}
      onSelectionChange={(keys) => {
        const [id] = keys;
        if (id !== undefined) onChange(String(id));
      }}
      className="mx-auto mt-1 flex w-fit max-w-126 flex-wrap justify-center gap-1"
    >
      {options.map((option) => (
        <ToggleButton
          key={option.id}
          id={option.id}
          variant="ghost"
          className="max-w-40 rounded-md px-2.5 text-[0.8125rem] font-normal text-muted data-[selected=true]:bg-accent-soft data-[selected=true]:font-medium data-[selected=true]:text-accent-soft-foreground"
        >
          <span className="truncate">{option.label}</span>
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
