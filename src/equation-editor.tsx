import {
  Button,
  Checkbox,
  Input,
  Label,
  Modal,
  TextField,
} from '@heroui/react';
import { type ReactNode, useCallback, useState } from 'react';
import { equationClasses } from './block-classes.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { maxLatexLength } from './equation-options.ts';

export interface Equation {
  latex: string;
  inline: boolean;
}

/** Drawn by the reader's own function, so both show the same formula. */
export function EquationPreview({ latex, inline }: Equation) {
  const [drawn, setDrawn] = useState<Equation & { formula: ReactNode }>();
  const load = useCallback(
    (element: HTMLSpanElement | null) => {
      if (!element || !latex) return;
      let active = true;
      const show = (formula: ReactNode) => {
        if (active) setDrawn({ latex, inline, formula });
      };
      void import('./reader-math.ts').then(
        ({ renderMath }) => show(renderMath(latex, inline)),
        () => show(null)
      );
      return () => {
        active = false;
      };
    },
    [latex, inline]
  );
  const current =
    drawn?.latex === latex && drawn.inline === inline ? drawn : undefined;
  return (
    <span
      ref={load}
      className={equationClasses.source}
      data-invalid={current?.formula === null ? 'true' : undefined}
    >
      {current?.formula ?? latex}
    </span>
  );
}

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
