import { Checkbox } from '@heroui/react';
import { emptyCheckboxBorder } from './block-classes.ts';
import { cn } from './cn.ts';

export { emptyCheckboxBorder } from './block-classes.ts';

export const markerSize = 18;
export const controlSize = 16;
export const markerOffset = (markerSize - controlSize) / 2;
export const markerTop = 5;

export interface ChecklistCheckboxVisualProps {
  checked: boolean;
  disabled: boolean;
  focused: boolean;
  hovered: boolean;
  left?: number;
  top?: number;
}

/**
 * The HeroUI checkbox that paints a Lexical checklist marker. The item itself
 * remains the single accessible checkbox and owns Lexical's click, touch,
 * keyboard and undo behavior; this visual is hidden from assistive technology
 * and never takes pointer events or focus.
 */
export function ChecklistCheckboxVisual({
  checked,
  disabled,
  focused,
  hovered,
  left = 0,
  top = 0,
}: ChecklistCheckboxVisualProps) {
  return (
    <span
      aria-hidden="true"
      data-editor-checklist-visual={checked ? 'checked' : 'unchecked'}
      data-focus-visible={focused ? 'true' : undefined}
      data-hovered={hovered ? 'true' : undefined}
      className={cn(
        'pointer-events-none absolute z-[1] block',
        'data-[focus-visible=true]:[&_[data-slot=checkbox-control]]:ring-2',
        'data-[focus-visible=true]:[&_[data-slot=checkbox-control]]:ring-focus',
        'data-[focus-visible=true]:[&_[data-slot=checkbox-control]]:ring-offset-0',
        'data-[hovered=true]:[&_[data-slot=checkbox-control]]:before:bg-accent-hover'
      )}
      style={{
        left,
        top,
        width: controlSize,
        height: controlSize,
      }}
    >
      <Checkbox isSelected={checked} isDisabled={disabled}>
        <Checkbox.Content>
          <Checkbox.Control
            className={checked ? undefined : emptyCheckboxBorder}
          >
            <Checkbox.Indicator />
          </Checkbox.Control>
        </Checkbox.Content>
      </Checkbox>
    </span>
  );
}
