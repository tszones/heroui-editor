/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Button, Switch } from '@heroui/react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useRef } from 'react';
import { formatMessage, useMessages } from '../../i18n/provider.tsx';
import type { PreviewOptions } from '../../lib/example-options.ts';
import { EditorLanguageMenu } from '../editor-language.tsx';

export function ExampleActions({
  id,
  label,
  open,
  ownLanguage,
  onToggle,
  onReset,
}: {
  id?: string;
  label: string;
  open: boolean;
  ownLanguage: boolean;
  onToggle: () => void;
  onReset: () => void;
}) {
  const t = useMessages();
  return (
    <div className="docs-example-actions">
      {ownLanguage ? null : <EditorLanguageMenu />}
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={formatMessage(t.examplesUi.resetExample, { label })}
        onPress={onReset}
      >
        <RotateCcw className="size-3.5" />
      </Button>
      {id ? (
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          className="docs-example-controls-toggle"
          aria-label={
            open ? t.examplesUi.hideProperties : t.examplesUi.showProperties
          }
          aria-expanded={open}
          aria-controls={id}
          onPress={onToggle}
        >
          <SlidersHorizontal className="size-4" />
        </Button>
      ) : null}
    </div>
  );
}

function ResetControls({
  dirty,
  onReset,
}: {
  dirty: boolean;
  onReset: () => void;
}) {
  const t = useMessages();
  return (
    <div className="flex h-8 items-center">
      <Button
        size="sm"
        variant="ghost"
        className="docs-example-reset"
        isDisabled={!dirty}
        onPress={onReset}
      >
        <RotateCcw className="size-3.5" /> {t.examplesUi.resetControls}
      </Button>
    </div>
  );
}

function BooleanControl({
  name,
  value,
  onChange,
}: {
  name: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Switch className="w-full" isSelected={value} onChange={onChange}>
      <Switch.Content className="h-6 w-full justify-between">
        <span className="font-mono text-xs leading-4 font-normal text-muted">
          {name}
        </span>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
      </Switch.Content>
    </Switch>
  );
}

function focusFirstControl(panel: HTMLElement | null) {
  requestAnimationFrame(() =>
    panel
      ?.querySelector<HTMLElement>(
        "button:not(:disabled), input, [tabindex='0']"
      )
      ?.focus()
  );
}

export function ExampleControls({
  id,
  open,
  defaults,
  values,
  onChange,
}: {
  id: string;
  open: boolean;
  defaults: PreviewOptions;
  values: PreviewOptions;
  onChange: (values: PreviewOptions) => void;
}) {
  const t = useMessages();
  const panelRef = useRef<HTMLFieldSetElement>(null);
  const dirty = Object.keys(defaults).some(
    (key) => values[key] !== defaults[key]
  );
  const reset = () => {
    const hadFocus = document.activeElement instanceof HTMLButtonElement;
    onChange({ ...defaults });
    if (hadFocus) focusFirstControl(panelRef.current);
  };

  return (
    <fieldset
      id={id}
      ref={panelRef}
      aria-label={t.examplesUi.propertiesLabel}
      className="docs-example-panel"
      data-open={open || undefined}
      inert={!open}
    >
      <ResetControls dirty={dirty} onReset={reset} />
      <div className="flex flex-col gap-3">
        {Object.keys(defaults).map((name) => (
          <BooleanControl
            key={name}
            name={name}
            value={values[name] ?? false}
            onChange={(value) => onChange({ ...values, [name]: value })}
          />
        ))}
      </div>
    </fieldset>
  );
}
