import {
  $codeParts,
  $createCodeGroupNode,
  $isCodeGroupNode,
  type BlockStylePartProps,
  CalloutChoices,
  CalloutIcon,
  type CalloutIconName,
  type CalloutTone,
  type CodeGroupNode,
  type CodeLanguage,
  CodeLanguageMenu,
  CopyCodeButton,
  calloutIcons,
  calloutTones,
  codeLanguageLabel,
  codeLanguages,
  readCodeSource,
  setCallout,
  setCodeLanguage,
  setFocusColumn,
  setSectionOpen,
  toggleCodeLinePrefix,
  useBlockImage,
  useCallout,
  useCodePart,
  useCodeSource,
  useListItems,
  useSectionOpen,
  useTableColumns,
} from 'heroui-editor';
import { $getRoot } from 'heroui-editor/runtime';
import { editor, key, show } from './your-app.ts';

// #region CalloutIcon
export const icon = <CalloutIcon editor={editor} blockKey={key} />;
// #endregion

// #region CalloutChoices
export const choices = <CalloutChoices editor={editor} blockKey={key} />;
// #endregion

// #region useCallout
export function ToneName({ blockKey }: BlockStylePartProps) {
  return useCallout(blockKey).tone;
}
// #endregion

export function callouts() {
  // #region setCallout CalloutTone CalloutIconName
  const tone: CalloutTone = 'warning';
  const icon: CalloutIconName = 'bell';
  setCallout(editor, key, { tone, icon });
  // #endregion
  // #region calloutTones
  show(calloutTones); // info, success, warning, danger, neutral
  // #endregion
  // #region calloutIcons
  show(Object.keys(calloutIcons)); // info, lightbulb, check…
  // #endregion
}

// #region CodeLanguageMenu
export const languages = <CodeLanguageMenu editor={editor} language="tsx" />;
// #endregion

// #region CopyCodeButton
export const copy = <CopyCodeButton blockKey={key} compact />;
// #endregion

// #region useCodeSource
export function LineCount({ blockKey }: BlockStylePartProps) {
  return <span>{useCodeSource(blockKey).split('\n').length} lines</span>;
}
// #endregion

// #region useCodePart
export function PartLabel({ blockKey }: BlockStylePartProps) {
  const { index, count } = useCodePart(blockKey);
  return count > 1 ? <span>{index === 0 ? 'Command' : 'Result'}</span> : null;
}
// #endregion

export function codeBlocks() {
  // #region setCodeLanguage CodeLanguage
  const language: CodeLanguage = 'typescript';
  setCodeLanguage(editor, language);
  // #endregion
  // #region codeLanguages
  show(codeLanguages.map(({ label }) => label));
  // #endregion
  // #region codeLanguageLabel
  show(codeLanguageLabel('tsx')); // TSX
  // #endregion
  // #region readCodeSource
  show(readCodeSource(editor, key));
  // #endregion
  // #region toggleCodeLinePrefix
  toggleCodeLinePrefix(editor, key, '+', ['+', '-']);
  // #endregion
  // #region $createCodeGroupNode CodeGroupNode
  editor.update(() => {
    const group: CodeGroupNode = $createCodeGroupNode();
    $getRoot().append(group);
  });
  // #endregion
  // #region $codeParts $isCodeGroupNode
  editor.read(() => {
    const [first] = $getRoot().getChildren();
    if ($isCodeGroupNode(first)) show($codeParts(first).length);
  });
  // #endregion
}

// #region useTableColumns TableColumn
export function Totals({ blockKey }: BlockStylePartProps) {
  return useTableColumns(blockKey)
    .filter(({ isNumber }) => isNumber)
    .map(({ label, total }) => (
      <span key={label}>
        {label}: {total}
      </span>
    ));
}
// #endregion

export function columns() {
  // #region setFocusColumn
  setFocusColumn(editor, key, 1);
  // #endregion
}

// #region useListItems ListItemInfo
export function Progress({ blockKey }: BlockStylePartProps) {
  const items = useListItems(blockKey);
  const done = items.filter(({ checked }) => checked).length;
  return <progress aria-label="Done" value={done} max={items.length} />;
}
// #endregion

// #region useBlockImage
export function PictureCredit({ blockKey }: BlockStylePartProps) {
  return <figcaption>{useBlockImage(blockKey)?.altText}</figcaption>;
}
// #endregion

// #region useSectionOpen setSectionOpen
export function SectionToggle({ editor, blockKey }: BlockStylePartProps) {
  const isOpen = useSectionOpen(blockKey);
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={() => setSectionOpen(editor, blockKey, !isOpen)}
    >
      Details
    </button>
  );
}
// #endregion
