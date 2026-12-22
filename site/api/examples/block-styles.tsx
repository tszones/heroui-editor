import {
  BlockCaption,
  type BlockStyle,
  BlockStyleButton,
  BlockStyleChoice,
  type BlockStyleChoiceOption,
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  type BlockStyles,
  type BlockSwitch,
  type CalloutBlockStyle,
  type CodeBlockStyle,
  type CodeGroupStyle,
  CodeHeader,
  type CodeHeaderProps,
  type CodeLineMark,
  Editor,
  type EmbedBlockStyle,
  EmbedRemoveButton,
  type EmbedViewProps,
  gridTable,
  openBlockStyles,
  plainCode,
  type StyledBlock,
  setBlockCaption,
  setBlockStyle,
  setBlockSwitch,
  setCallout,
  type TableBlockStyle,
  useBlockLook,
  useBlockStyle,
  useCallout,
  useCodeTabs,
} from 'heroui-editor';
import { editor, key } from './your-app.ts';

// #region BlockStyleOf BlockStyle StyledBlock
const centeredQuote: BlockStyleOf<'quote'> = {
  block: 'quote',
  id: 'center',
  label: 'Centered',
  className: 'text-center text-xl',
  preview: (
    <BlockStylePreview>
      <path d="M10 10h26M14 18h18" />
    </BlockStylePreview>
  ),
};
// #endregion

// #region BlockStyles
const blockStyles: BlockStyles = { quote: [centeredQuote] };
export const styledEditor = <Editor blockStyles={blockStyles} />;
// #endregion

// #region BlockStylePreview
export const preview = (
  <BlockStylePreview>
    <path d="M2 6h42M2 15h42M2 24h24" />
  </BlockStylePreview>
);
// #endregion

// #region gridTable TableBlockStyle
const plainTable: TableBlockStyle = {
  ...gridTable,
  id: 'plain',
  label: 'Plain',
  className: 'my-4 w-full',
};
export const tables: BlockStyles = { table: [gridTable, plainTable] };
// #endregion

// #region plainCode CodeBlockStyle CodeLineMark
const removed: CodeLineMark = { tone: 'removed', sign: '-' };
const diff: CodeBlockStyle = {
  ...plainCode,
  id: 'diff',
  label: 'Diff',
  lineMark: (line) => (line.startsWith('-') ? removed : null),
};
export const code: BlockStyles = { code: [plainCode, diff] };
// #endregion

// #region CodeHeader CodeHeaderProps
export function CodeHeaderWithName(props: CodeHeaderProps) {
  return (
    <div className="flex">
      <BlockCaption blockKey={props.blockKey} label="File name" />
      <CodeHeader {...props} />
    </div>
  );
}
// #endregion

// #region CodeGroupStyle
const group: CodeGroupStyle = { Header: Tabs, size: 2, tabs: true };
export const tabs: CodeBlockStyle = { ...plainCode, id: 'tabs', group };
// #endregion

// #region useCodeTabs CodeTab
function Tabs({ blockKey }: BlockStylePartProps) {
  const { tabs, select } = useCodeTabs(blockKey);
  return tabs.map(({ key, caption, isActive }) => (
    <button
      key={key}
      type="button"
      aria-pressed={isActive}
      onClick={() => select(key)}
    >
      {caption}
    </button>
  ));
}
// #endregion

// #region EmbedBlockStyle EmbedViewProps
function EmbedLink({ url, provider }: EmbedViewProps) {
  return <a href={url}>Open in {provider}</a>;
}
export const linkEmbed: EmbedBlockStyle = {
  block: 'embed',
  id: 'link',
  label: 'Link',
  preview,
  View: EmbedLink,
};
// #endregion

// #region EmbedRemoveButton
export function EmbedLine({ blockKey, url, provider }: EmbedViewProps) {
  return (
    <p>
      <a href={url}>{url}</a>
      <EmbedRemoveButton blockKey={blockKey} provider={provider} />
    </p>
  );
}
// #endregion

// #region CalloutBlockStyle
export const plainNote: CalloutBlockStyle = {
  block: 'callout',
  id: 'plain',
  label: 'Plain',
  preview,
  hasIcon: false,
};
// #endregion

// #region BlockStyleChoice BlockStyleChoiceOption BlockStylePartProps
const tones: BlockStyleChoiceOption[] = [
  { id: 'info', label: 'Info' },
  { id: 'warning', label: 'Warning' },
];
export function ToneChoice({ editor, blockKey }: BlockStylePartProps) {
  const { tone } = useCallout(blockKey);
  return (
    <BlockStyleChoice
      label="Tone"
      options={tones}
      value={tone}
      onChange={(id) =>
        setCallout(editor, blockKey, {
          tone: id === 'info' ? 'info' : 'warning',
        })
      }
    />
  );
}
// #endregion

// #region BlockCaption
export const caption = <BlockCaption blockKey={key} label="Table title" />;
// #endregion

// #region BlockStyleButton
export const styleButton = <BlockStyleButton blockKey={key} />;
// #endregion

export function looks(style: BlockStyle) {
  // #region openBlockStyles
  openBlockStyles(editor, key);
  // #endregion
  // #region setBlockStyle
  setBlockStyle(editor, key, 'center');
  // #endregion
  // #region setBlockSwitch BlockSwitch
  const option: BlockSwitch = 'lineNumbers';
  setBlockSwitch(editor, key, option, true);
  // #endregion
  // #region setBlockCaption
  setBlockCaption(editor, key, 'vite.config.ts');
  // #endregion
  return style.id;
}

// #region useBlockLook
export function Attribution({ blockKey }: BlockStylePartProps) {
  const { caption } = useBlockLook(blockKey);
  return caption ? <p>— {caption}</p> : null;
}
// #endregion

// #region useBlockStyle
export function StyleId({ blockKey }: BlockStylePartProps) {
  return useBlockStyle(blockKey)?.id ?? 'built-in';
}
// #endregion
