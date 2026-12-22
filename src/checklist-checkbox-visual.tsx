import { Checkbox } from '@heroui/react';
import { cn } from './cn.ts';

export const markerSize = 18;
export const controlSize = 16;
export const markerOffset = (markerSize - controlSize) / 2;
export const markerTop = 5;

/**
 * An empty box is only its border, and the field border of most themes is
 * near 1.3:1 on white. Mixing the text colour in keeps it above 3:1 in light
 * and dark. A theme without field borders still gets one here.
 */
export const emptyCheckboxBorder =
  'border-[color-mix(in_oklab,var(--foreground)_60%,var(--background))] [border-width:max(1px,var(--border-width-field,1px))]';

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
