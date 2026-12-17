import {
  Button,
  Checkbox,
  Input,
  Label,
  Modal,
  TextField,
} from '@heroui/react';
import { useCallback, useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';

export interface Equation {
  latex: string;
  inline: boolean;
}

/** MathML keeps the renderer independent of a second font or CSS bundle. */
export function EquationPreview({ latex, inline }: Equation) {
  const render = useCallback(
    (element: HTMLSpanElement | null) => {
      if (!element) return;
      let active = true;
      element.textContent = latex;
      element.removeAttribute('data-invalid');
      if (latex && latex.length <= 4096) {
        void import('katex')
          .then(({ default: katex }) => {
            if (active)
              katex.render(latex, element, {
                displayMode: !inline,
                output: 'mathml',
                trust: false,
                throwOnError: true,
                maxExpand: 500,
                maxSize: 24,
                strict: 'ignore',
              });
          })
          .catch(() => {
            if (!active) return;
            element.textContent = latex;
            element.dataset.invalid = 'true';
          });
      }
      return () => {
        active = false;
      };
    },
    [latex, inline]
  );
  return (
    <span ref={render} className="wrap-anywhere data-[invalid]:text-danger" />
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
          maxLength={4096}
        >
          <Label>{writing.latex}</Label>
          <Input className="font-mono" placeholder={writing.latexPlaceholder} />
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
