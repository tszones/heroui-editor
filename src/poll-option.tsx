import { Checkbox, Label } from '@heroui/react';
import { emptyCheckboxBorder } from './block-classes.ts';

export interface PollOptionProps {
  label: string;
  selected: boolean;
  disabled: boolean;
  toggle: () => void;
}

export function PollOption({
  label,
  selected,
  disabled,
  toggle,
}: PollOptionProps) {
  return (
    <Checkbox isSelected={selected} isDisabled={disabled} onChange={toggle}>
      <Checkbox.Content>
        <Checkbox.Control
          className={selected ? undefined : emptyCheckboxBorder}
        >
          <Checkbox.Indicator />
        </Checkbox.Control>
        <Label className="wrap-anywhere">{label}</Label>
      </Checkbox.Content>
    </Checkbox>
  );
}
