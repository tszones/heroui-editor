import type * as Hero from '@heroui/react';
import { createElement, type ElementType } from 'react';
import { presentation, useLibrary } from './library.ts';
import { I18nProvider, useLocale, useFilter } from 'react-aria-components';
export { I18nProvider, useLocale, useFilter };

type Queue = (typeof import('@heroui/react'))['toast'];
function send(kind: 'success' | 'danger' | 'warning') {
  return (...args: Parameters<Queue['success']>) => {
    const library = document.documentElement.dataset.library === 'shadcn' ? 'shadcn' : 'hero';
    const queue = presentation(library)?.toast as Queue | undefined;
    if (!queue) throw new Error('Toast presentation has not loaded');
    queue[kind](...args);
  };
}
export const toast = { success: send('success'), danger: send('danger'), warning: send('warning') };

// Links can be declared at module scope. Return static class names for the
// two independent, root-scoped sheets so links also update without remounting.
export function buttonVariants({ size = 'md', variant = 'primary', fullWidth, className }: {
  size?: string; variant?: string; fullWidth?: boolean; className?: string;
} = {}) {
  return ['button', fullWidth && 'button--full-width', 'button--' + size,
    'button--' + variant, 'sc-button', 'sc-' + size, 'sc-' + variant,
    fullWidth && 'sc-wide', className].filter(Boolean).join(' ');
}

// The website build selects controls. Registry files and npm exports keep
// their original imports. Missing presentation exports fail at build time.
function control<K extends keyof typeof Hero>(name: K, parts = ''): (typeof Hero)[K] {
  function bind(part?: string) {
    function SiteControl(props: Record<string, unknown>) {
      const library = useLibrary();
      const selected = presentation(library)?.[name];
      const component = part ? (selected as Record<string, unknown>)[part] : selected;
      return createElement(component as ElementType, props);
    }
    SiteControl.displayName = part ? name + '.' + part : name;
    return SiteControl;
  }
  return Object.assign(bind(), Object.fromEntries(parts.split(' ').filter(Boolean).map(key => [key, bind(key)]))) as unknown as (typeof Hero)[K];
}

export const RadioGroup = /* @__PURE__ */ control('RadioGroup');
export const Radio = /* @__PURE__ */ control('Radio', 'Content');
export const Surface = /* @__PURE__ */ control('Surface');
export const Card = /* @__PURE__ */ control('Card', 'Content Header Title');
export const Description = /* @__PURE__ */ control('Description');
export const ScrollShadow = /* @__PURE__ */ control('ScrollShadow');
export const Chip = /* @__PURE__ */ control('Chip');
export const Alert = /* @__PURE__ */ control('Alert', 'Content Description Indicator Title');
export const Table = /* @__PURE__ */ control('Table', 'Body Cell Column Content Header Row ScrollContainer');
export const NumberField = /* @__PURE__ */ control('NumberField', 'DecrementButton Group IncrementButton Input');
export const Calendar = /* @__PURE__ */ control('Calendar', 'Cell Grid GridBody GridHeader Header HeaderCell Heading NavButton');
export const Button = /* @__PURE__ */ control('Button');
export const ToggleButton = /* @__PURE__ */ control('ToggleButton');
export const ToggleButtonGroup = /* @__PURE__ */ control('ToggleButtonGroup', 'Separator');
export const Toolbar = /* @__PURE__ */ control('Toolbar');
export const Separator = /* @__PURE__ */ control('Separator');
export const Dropdown = /* @__PURE__ */ control('Dropdown', 'Item ItemIndicator Section Menu Popover SubmenuIndicator SubmenuTrigger');
export const Menu = /* @__PURE__ */ control('Menu', 'Item Section');
export const Tooltip = /* @__PURE__ */ control('Tooltip', 'Content');
export const Popover = /* @__PURE__ */ control('Popover', 'Content Dialog Trigger');
export const Modal = /* @__PURE__ */ control('Modal', 'Backdrop Container Dialog Header Heading Body Footer CloseTrigger');
export const AlertDialog = /* @__PURE__ */ control('AlertDialog', 'Backdrop Container Dialog Header Heading Body Footer Icon');
export const Drawer = /* @__PURE__ */ control('Drawer', 'Backdrop Content Dialog Header Heading Body Footer CloseTrigger Handle');
export const TextField = /* @__PURE__ */ control('TextField');
export const Input = /* @__PURE__ */ control('Input');
export const TextArea = /* @__PURE__ */ control('TextArea');
export const Label = /* @__PURE__ */ control('Label');
export const InputGroup = /* @__PURE__ */ control('InputGroup', 'Input Prefix Suffix');
export const SearchField = /* @__PURE__ */ control('SearchField', 'Group Input SearchIcon ClearButton');
export const Switch = /* @__PURE__ */ control('Switch', 'Content Control Thumb');
export const Checkbox = /* @__PURE__ */ control('Checkbox', 'Control Indicator Content');
export const Disclosure = /* @__PURE__ */ control('Disclosure', 'Heading Indicator Body Trigger Content');
export const Select = /* @__PURE__ */ control('Select', 'Trigger Value Popover Indicator');
export const ListBox = /* @__PURE__ */ control('ListBox', 'Item ItemIndicator');
export const Tabs = /* @__PURE__ */ control('Tabs', 'List ListContainer Panel Tab Indicator');
export const Header = /* @__PURE__ */ control('Header');
export const Autocomplete = /* @__PURE__ */ control('Autocomplete', 'Filter');
export const Avatar = /* @__PURE__ */ control('Avatar', 'Image Fallback');
export const ProgressBar = /* @__PURE__ */ control('ProgressBar', 'Track Fill Output');
export const ProgressCircle = /* @__PURE__ */ control('ProgressCircle', 'Track TrackCircle FillCircle');
export const Slider = /* @__PURE__ */ control('Slider', 'Track Fill Thumb');
export const Spinner = /* @__PURE__ */ control('Spinner');
export const Toast = /* @__PURE__ */ control('Toast', 'Provider');
export const Form = /* @__PURE__ */ control('Form');
export const FieldError = /* @__PURE__ */ control('FieldError');
