import { Button, Dropdown } from '@heroui/react';
import { Check, ChevronDown } from 'lucide-react';

export function OptionMenu<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { id: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const current = options.find(({ id }) => id === value)?.label;
  return (
    <Dropdown>
      <Button size="sm" variant="ghost" className="markdown-tool-option">
        <span className="text-muted">{label}</span>
        {current}
        <ChevronDown aria-hidden="true" className="size-3.5" />
      </Button>
      <Dropdown.Popover placement="bottom start">
        <Dropdown.Menu
          aria-label={label}
          selectionMode="single"
          selectedKeys={[value]}
          disallowEmptySelection
          onAction={(key) => onChange(String(key) as T)}
        >
          {options.map((option) => (
            <Dropdown.Item
              key={option.id}
              id={option.id}
              textValue={option.label}
            >
              <Check
                aria-hidden="true"
                className={
                  option.id === value ? 'size-3.5' : 'invisible size-3.5'
                }
              />
              {option.label}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
