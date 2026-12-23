import type { ComponentType } from 'react';
import type { PartName } from './demand-failure.tsx';
import { demandPart, linkField, type Waiting } from './demand-part.tsx';
import { demandStore } from './demand-store.ts';
import { giveMenuIcons } from './late-icon.tsx';
import { PollOptionSpace } from './reader-checkbox.tsx';
import { returnToEditor } from './return-to-editor.ts';

type Panels = typeof import('./panels.tsx');

const panels = demandStore(async () => {
  const part = await import('./panels.tsx');
  giveMenuIcons(part.menuIcons);
  return part;
});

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
    name: ({ writing }) => writing.insert,
    onClose: ({ close }) => close,
  }
);
export const BlockStylePanel: Panels['BlockStylePanel'] = panel(
  (all) => all.BlockStylePanel,
  { onClose: ({ close }) => close }
);
/** Tone and icon choices, for the icon's menu and the style panel. */
export const CalloutChoices: Panels['CalloutChoices'] = panel(
  (all) => all.CalloutChoices,
  {
    name: ({ callout }) => callout.title,
    placeholder: () => <div className="h-39.5 w-59" />,
  }
);
export const EquationDialog: Panels['EquationDialog'] = panel(
  (all) => all.EquationDialog,
  { name: ({ writing }) => writing.equation, onClose: ({ close }) => close }
);
export const FindBar: Panels['FindBar'] = panel((all) => all.FindBar, {
  field: { className: 'shrink-0 border-b border-separator px-2 py-1.5' },
  name: ({ commands }) => commands.findReplace,
  onClose: ({ close }) => close,
});
export const ImageInsertDialog: Panels['ImageInsertDialog'] = panel(
  (all) => all.ImageInsertDialog,
  {
    name: ({ commands }) => commands.insertImage,
    onClose: ({ onClose }) => onClose,
  }
);
export const InsertForm: Panels['InsertForm'] = panel((all) => all.InsertForm, {
  name: ({ writing }) => writing.insert,
  onClose: ({ close }) => close,
});
export const LinkInput: Panels['LinkInput'] = panel(
  (all) => all.LinkInput,
  linkField
);
export const PollOption: Panels['PollOption'] = panel((all) => all.PollOption, {
  placeholder: ({ label, selected }) => (
    <PollOptionSpace label={label} selected={selected} />
  ),
  quiet: true,
});
export const TableSize: Panels['TableSize'] = panel((all) => all.TableSize, {
  name: ({ table }) => table.label,
  placeholder: () => <div className="h-26 w-63" />,
});
export const ToolbarField: Panels['ToolbarField'] = panel(
  (all) => all.ToolbarField,
  {
    field: { className: 'w-full' },
    name: ({ comments, commands, suggestions }, { snapshot }) => {
      if (snapshot.view === 'comment') return comments.placeholder;
      return snapshot.view === 'suggest'
        ? suggestions.suggestLabel
        : commands.link;
    },
    onClose:
      ({ controller }) =>
      () => {
        controller.show('tools');
        returnToEditor(controller.editor);
      },
  }
);

/** Room for a menu whose rows are on the way. */
const menu = (name: PartName) => ({
  name,
  placeholder: () => <div className="h-40 w-48" />,
});

export const AlignmentList: Panels['AlignmentList'] = panel(
  (all) => all.AlignmentList,
  menu(({ commands }) => commands.alignment)
);
export const BlockTypeList: ComponentType = panel(
  (all) => all.BlockTypeList,
  menu(({ commands }) => commands.blockType)
);
export const CodeLanguageList: Panels['CodeLanguageList'] = panel(
  (all) => all.CodeLanguageList,
  menu(({ commands }) => commands.codeLanguage)
);
export const ColorSwatches: ComponentType = panel(
  (all) => all.ColorSwatches,
  menu(({ commands }) => commands.color)
);
export const InsertList: Panels['InsertList'] = panel(
  (all) => all.InsertList,
  menu(({ writing }) => writing.insert)
);
export const MoreFormatList: Panels['MoreFormatList'] = panel(
  (all) => all.MoreFormatList,
  menu(({ commands }) => commands.formatting)
);
export const OutlineList: Panels['OutlineList'] = panel(
  (all) => all.OutlineList,
  menu(({ outline }) => outline.label)
);
export const TextStyleList: Panels['TextStyleList'] = panel(
  (all) => all.TextStyleList,
  menu(({ commands }) => commands.formatting)
);
