import { Button, Checkbox, Label, Modal, TextField } from '@heroui/react';
import { useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { maxLatexLength } from './equation-options.ts';
import { type Equation, EquationPreview } from './equation-preview.tsx';
import { Input } from './text-input.tsx';

export function EquationFields({
  insert,
  initial,
  remove,
}: {
  insert: (value: string, inline: boolean) => void;
  initial?: Equation;
  remove?: () => void;
}) {
  const { writing, link } = useEditorMessages();
  const [latex, setLatex] = useState(initial?.latex ?? '');
  const [inline, setInline] = useState(initial?.inline ?? false);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (latex.trim()) insert(latex.trim(), inline);
      }}
    >
      <Modal.Body className="flex flex-col gap-3">
        <TextField
          fullWidth
          value={latex}
          onChange={setLatex}
          isRequired
          maxLength={maxLatexLength}
        >
          <Label>{writing.latex}</Label>
          <Input
            // LaTeX reads left to right; the prompt follows the language.
            dir={latex ? 'ltr' : undefined}
            className="font-mono"
            placeholder={writing.latexPlaceholder}
            autoFocus
          />
        </TextField>
        {initial ? null : (
          <Checkbox isSelected={inline} onChange={setInline}>
            <Checkbox.Content>
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>

              <Label>{writing.inline}</Label>
            </Checkbox.Content>
          </Checkbox>
        )}
        {latex && (
          <div className="overflow-x-auto rounded-lg border border-separator bg-surface-secondary p-3">
            <EquationPreview latex={latex} inline={inline} />
          </div>
        )}
      </Modal.Body>
      <Modal.Footer>
        {remove && (
          <Button variant="ghost" onPress={remove}>
            {writing.remove}
          </Button>
        )}
        <Button type="submit" isDisabled={!latex.trim()}>
          {initial ? link.apply : writing.insert}
        </Button>
      </Modal.Footer>
    </form>
  );
}
