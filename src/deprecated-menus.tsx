/** Trigger menus of 0.8, from before `defineTrigger`. */
import { renamed } from './deprecation.ts';
import type { SuggestionMenuDefinition } from './trigger-menu-types.ts';
import { MenuSession } from './trigger-menus.tsx';

/** @deprecated Use the props of `TriggerMenus`. */
export interface SuggestionMenusProps {
  menus: readonly SuggestionMenuDefinition[];
  disabled?: boolean;
}

/** @deprecated Use `TriggerMenus` with `defineTrigger`. */
export const SuggestionMenus = /* @__PURE__ */ renamed(
  'SuggestionMenus',
  'TriggerMenus with defineTrigger',
  ({ menus, disabled }: SuggestionMenusProps) =>
    disabled || menus.length === 0 ? null : <MenuSession menus={menus} />
);

export type {
  /** @deprecated Use the argument of `items` in `defineTrigger`. */
  SuggestionMenuContext,
  /** @deprecated Use `TriggerOptions` of `heroui-editor/extend`. */
  SuggestionMenuDefinition,
  /** @deprecated Use `TriggerItem` of `heroui-editor/extend`. */
  SuggestionMenuItem,
} from './trigger-menu-types.ts';
