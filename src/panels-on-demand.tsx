import type { ComponentType } from 'react';
import { demandPart, heldRow, type Waiting } from './demand-part.tsx';
import { demandStore } from './demand-store.ts';
import { PollOptionSpace } from './reader-checkbox.tsx';

type Panels = typeof import('./panels.tsx');

const panels = demandStore(() => import('./panels.tsx'));

/**
 * Starts the download before the click, when a pointer or the focus reaches a
 * control that opens a panel. Safe to call often.
 */
export const warmPanels = panels.warm;

/** For tests that open a panel and look at it in the same tick. */
export const loadPanels = panels.start;

const panel = <Props extends object>(
  pick: (panels: Panels) => ComponentType<Props>,
  waiting?: Waiting<Props>
) => demandPart(panels, pick, waiting);

export const AnnotationDialog: Panels['AnnotationDialog'] = panel(
  (all) => all.AnnotationDialog,
  {
    onClose: ({ close }) => close,
  }
);
export const BlockStylePanel: Panels['BlockStylePanel'] = panel(
  (all) => all.BlockStylePanel,
  {
    onClose: ({ close }) => close,
  }
);
/** Tone and icon choices, for the icon's menu and the style panel. */
export const CalloutChoices: Panels['CalloutChoices'] = panel(
  (all) => all.CalloutChoices,
  {
    placeholder: () => <div className="h-39.5 w-59" />,
  }
);
export const EquationDialog: Panels['EquationDialog'] = panel(
  (all) => all.EquationDialog,
  {
    onClose: ({ close }) => close,
  }
);
export const FindBar: Panels['FindBar'] = panel((all) => all.FindBar);
export const ImageDialog: Panels['ImageDialog'] = panel(
  (all) => all.ImageDialog,
  {
    onClose: ({ onClose }) => onClose,
  }
);
export const InsertForm: Panels['InsertForm'] = panel((all) => all.InsertForm, {
  onClose: ({ close }) => close,
});
export const LinkInput: Panels['LinkInput'] = panel((all) => all.LinkInput, {
  onClose: ({ onCancel }) => onCancel,
  placeholder: heldRow,
});
export const PollOption: Panels['PollOption'] = panel((all) => all.PollOption, {
  placeholder: ({ label, selected }) => (
    <PollOptionSpace label={label} selected={selected} />
  ),
  quiet: true,
});
export const TableSize: Panels['TableSize'] = panel((all) => all.TableSize, {
  placeholder: () => <div className="h-26 w-63" />,
});
export const ToolbarField: Panels['ToolbarField'] = panel(
  (all) => all.ToolbarField,
  {
    placeholder: heldRow,
  }
);

/** Room for a menu whose rows are on the way. */
const menu = { placeholder: () => <div className="h-40 w-48" /> };

export const AlignmentList: Panels['AlignmentList'] = panel(
  (all) => all.AlignmentList,
  menu
);
export const BlockTypeList: ComponentType = panel(
  (all) => all.BlockTypeList,
  menu
);
export const CodeLanguageList: Panels['CodeLanguageList'] = panel(
  (all) => all.CodeLanguageList,
  menu
);
export const ColorSwatches: ComponentType = panel(
  (all) => all.ColorSwatches,
  menu
);
export const InsertList: Panels['InsertList'] = panel(
  (all) => all.InsertList,
  menu
);
export const MoreFormatList: Panels['MoreFormatList'] = panel(
  (all) => all.MoreFormatList,
  menu
);
export const OutlineList: Panels['OutlineList'] = panel(
  (all) => all.OutlineList,
  menu
);
export const TextStyleList: Panels['TextStyleList'] = panel(
  (all) => all.TextStyleList,
  menu
);
