import { Button, InputGroup, Label, TextField } from '@heroui/react';
import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { maxColumns, maxRows } from './table-insert.ts';

/** The arrow keys change the number too, so the buttons are for the pointer. */
function Stepper({
  icon: Icon,
  isDisabled,
  onPress,
}: {
  icon: typeof Plus;
  isDisabled: boolean;
  onPress: () => void;
}) {
  return (
    <span aria-hidden="true">
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        excludeFromTabOrder
        isDisabled={isDisabled}
        onPress={onPress}
        className="w-9 rounded-none"
      >
        <Icon className="size-4" />
      </Button>
    </span>
  );
}

function Count({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <TextField
      type="number"
      className="w-30"
      value={value ? String(value) : ''}
      onChange={(text) =>
        onChange(Math.min(max, Math.max(0, Math.trunc(Number(text)))))
      }
    >
      <Label>{label}</Label>
      <InputGroup className="overflow-hidden">
        <InputGroup.Prefix className="p-0">
          <Stepper
            icon={Minus}
            isDisabled={value <= 1}
            onPress={() => onChange(value - 1)}
          />
        </InputGroup.Prefix>
        <InputGroup.Input
          min={1}
          max={max}
          inputMode="numeric"
          className="w-full min-w-0 px-0 text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <InputGroup.Suffix className="p-0">
          <Stepper
            icon={Plus}
            isDisabled={value >= max}
            onPress={() => onChange(value + 1)}
          />
        </InputGroup.Suffix>
      </InputGroup>
    </TextField>
  );
}

export function TableSize({
  onInsert,
}: {
  onInsert: (rows: number, columns: number) => void;
}) {
  const { table } = useEditorMessages();
  const [rows, setRows] = useState(3);
  const [columns, setColumns] = useState(3);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (rows && columns) onInsert(rows, columns);
      }}
    >
      <div className="flex gap-3">
        {(
          [
            [table.rows, rows, maxRows, setRows],
            [table.columns, columns, maxColumns, setColumns],
          ] as const
        ).map(([name, value, max, setValue]) => (
          <Count
            key={name}
            label={name}
            value={value}
            max={max}
            onChange={setValue}
          />
        ))}
      </div>
      <Button
        size="sm"
        type="submit"
        isDisabled={!rows || !columns}
        className="rounded-md"
      >
        {table.insert}
      </Button>
    </form>
  );
}
