import { ChevronDown, ChevronRight, ChevronLeft, Check, Info, Minus, Plus, Search, X } from 'lucide-react';
import { Children, cloneElement, createElement, isValidElement, type ElementType, type ReactNode } from 'react';
import * as Aria from 'react-aria-components';
import { Button, ToggleButton } from './button.tsx';
import './controls.css';
import { extras } from './extras.tsx';

// Preserve React Aria's collection, trigger and keyboard contexts across
// compound controls. Only the presentation owns variant names and slots.
function slot(Element: ElementType, name: string, defaults: Record<string,unknown> = {}) {
  return function Part({ variant, size, fullWidth, isIconOnly, ...props }:Record<string,unknown>) {
    return createElement(Element, { ...defaults, ...props, 'data-slot':name, 'data-variant':variant, 'data-size':size, 'data-full':fullWidth, 'data-icon-only':isIconOnly });
  };
}
const popover = slot(Aria.Popover,'popover',{offset:6});
const item = slot(Aria.MenuItem,'dropdown-menu-item');
const section = slot(Aria.MenuSection,'dropdown-menu-group');
const Menu = Object.assign(slot(Aria.Menu,'dropdown-menu'),{Item:item,Section:section});
const check = () => <Check aria-hidden="true" size={15} data-slot="item-indicator"/>;
const Dropdown = Object.assign(slot(Aria.MenuTrigger,'dropdown-menu-trigger'), {
  Menu, Item:item, Section:section, Popover:popover, ItemIndicator:check,
  SubmenuTrigger:Aria.SubmenuTrigger, SubmenuIndicator:ChevronRight,
});
const CloseTrigger = slot(Aria.Button,'dialog-close',{slot:'close',children:<X size={16} aria-hidden="true"/>});
const modal = {
  Backdrop:slot(Aria.ModalOverlay,'dialog-overlay',{isDismissable:true}),
  Container:slot(Aria.Modal,'dialog-container'), Dialog:slot(Aria.Dialog,'dialog-content'),
  Header:slot('div','dialog-header'), Heading:slot(Aria.Heading,'dialog-title',{slot:'title'}),
  Footer:slot('div','dialog-footer'), Body:slot('div','dialog-body'), CloseTrigger,
};
// A controlled overlay whose trigger lives outside the dialog does not
// have a pressable child for DialogTrigger to bind.
function DialogRoot({ children, ...props }: {children:ReactNode;isOpen?:boolean;onOpenChange?:(value:boolean)=>void}) {
  if (Children.count(children) === 1 && isValidElement<Record<string,unknown>>(children) && props.isOpen !== undefined) return cloneElement(children,props);
  return <Aria.DialogTrigger {...props}>{children}</Aria.DialogTrigger>;
}
const Modal = Object.assign((props:Parameters<typeof DialogRoot>[0])=><DialogRoot {...props}/>,modal);
const Drawer = Object.assign((props:Parameters<typeof DialogRoot>[0])=><DialogRoot {...props}/>,{...modal,Content:slot(Aria.Modal,'sheet'),Handle:slot('span','sheet-handle')});
const AlertDialog = Object.assign((props:Parameters<typeof DialogRoot>[0])=><DialogRoot {...props}/>,{...modal,Backdrop:slot(Aria.ModalOverlay,'dialog-overlay'),Icon:slot('span','alert-icon'),Dialog:slot(Aria.Dialog,'dialog-content',{role:'alertdialog'})});
const Popover = Object.assign((props:Parameters<typeof DialogRoot>[0])=><DialogRoot {...props}/>, {Content:popover, Dialog:slot(Aria.Dialog,'popover-content'),Trigger:slot(Aria.Button,'popover-button')});
const Tooltip = Object.assign(slot(Aria.TooltipTrigger,'tooltip-trigger'),{Content:slot(Aria.Tooltip,'tooltip')});
const Input = slot(Aria.Input,'input');
const SearchField = Object.assign(slot(Aria.SearchField,'search'),{Group:slot(Aria.Group,'search-group'),Input, SearchIcon:()=> <Search size={16} aria-hidden="true"/>, ClearButton:slot(Aria.Button,'clear',{children:<X size={14}/>})});
const InputGroup = Object.assign(slot(Aria.Group,'input-group'),{Input,Prefix:slot('span','prefix'),Suffix:slot('span','suffix')});
const Switch = Object.assign(slot(Aria.Switch,'switch'),{Content:slot('span','switch-content'),Control:slot('span','switch-track'),Thumb:slot('span','switch-thumb')});
const Checkbox = Object.assign(slot(Aria.Checkbox,'checkbox'),{Content:slot('span','checkbox-content'),Control:slot('span','checkbox-control'),Indicator:check});
const Disclosure = Object.assign(slot(Aria.Disclosure,'collapsible'),{Heading:slot(Aria.Heading,'collapsible-title'),Trigger:slot(Aria.Button,'collapsible-trigger',{slot:'trigger'}),Indicator:ChevronDown,Content:slot(Aria.DisclosurePanel,'collapsible-content'),Body:slot('div','collapsible-body')});
const Tabs = Object.assign(slot(Aria.Tabs,'tabs'),{List:slot(Aria.TabList,'tabs-list'),ListContainer:slot('div','tabs-container'),Tab:slot(Aria.Tab,'tabs-trigger'),Panel:slot(Aria.TabPanel,'tabs-content'),Indicator:()=>null});
const Select = Object.assign(slot(Aria.Select,'select'),{Trigger:slot(Aria.Button,'select-trigger'),Value:slot(Aria.SelectValue,'select-value'),Popover:popover,Indicator:ChevronDown});
const ListBox = Object.assign(slot(Aria.ListBox,'listbox'),{Item:slot(Aria.ListBoxItem,'select-item'),ItemIndicator:check});
const Separator = slot(Aria.Separator,'separator');
const Radio = Object.assign(slot(Aria.Radio,'radio'),{Content:slot('span','radio-content')});
const Card = Object.assign(slot('section','card'),{Header:slot('div','card-header'),Title:slot('h3','card-title'),Content:slot('div','card-content')});
const Alert = Object.assign(slot('div','alert',{role:'alert'}),{Title:slot('strong','alert-title'),Description:slot('div','alert-description'),Indicator:slot('span','alert-icon',{children:<Info size={16}/>}),Content:slot('div','alert-content')});
const Table = Object.assign(slot('div','table-container'),{ScrollContainer:slot('div','table-scroll'),Content:slot(Aria.Table,'table'),Header:Aria.TableHeader,Body:Aria.TableBody,Column:Aria.Column,Row:Aria.Row,Cell:Aria.Cell});
const NumberField = Object.assign(slot(Aria.NumberField,'number-field'),{Input,Group:slot(Aria.Group,'input-group'),IncrementButton:slot(Aria.Button,'increment',{slot:'increment',children:<Plus size={16}/>}),DecrementButton:slot(Aria.Button,'decrement',{slot:'decrement',children:<Minus size={16}/>})});
const Calendar = Object.assign(slot(Aria.Calendar,'calendar'),{Header:slot('header','calendar-header'),Heading:Aria.Heading,Grid:Aria.CalendarGrid,GridHeader:Aria.CalendarGridHeader,HeaderCell:Aria.CalendarHeaderCell,GridBody:Aria.CalendarGridBody,Cell:Aria.CalendarCell,NavButton:({slot:direction}:{slot:'next'|'previous'})=><Aria.Button slot={direction}>{direction==='next'?<ChevronRight size={16}/>:<ChevronLeft size={16}/>}</Aria.Button>});
export const controls:Record<string,unknown> = {
  ...extras,
  RadioGroup:slot(Aria.RadioGroup,'radio-group'),Radio,Card,Alert,Table,Calendar,NumberField,Surface:slot('div','surface'),Description:slot(Aria.Text,'description',{slot:'description'}),ScrollShadow:slot('div','scroll-area'),Chip:slot('span','badge'),
  Button,ToggleButton,ToggleButtonGroup:Object.assign(slot(Aria.ToggleButtonGroup,'toggle-group'),{Separator}),Toolbar:slot(Aria.Toolbar,'toolbar'),Separator,
  Dropdown,Menu,Tooltip,Popover,Modal,AlertDialog,Drawer,TextField:slot(Aria.TextField,'field'),Input,TextArea:slot(Aria.TextArea,'textarea'),Label:slot(Aria.Label,'label'),InputGroup,SearchField,Switch,Checkbox,Disclosure,Select,ListBox,Tabs,Header:slot(Aria.Header,'group-label'),
};
