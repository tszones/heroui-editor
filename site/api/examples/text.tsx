import {
  clearInlineFormatting,
  closeFind,
  Editor,
  EditorFindPanel,
  FindInput,
  FindPanel,
  type FindResult,
  fontFamilies,
  type InlineFormat,
  isWebUrl,
  LinkPanel,
  type LinkSearch,
  type LinkTarget,
  normalizeUrl,
  openFind,
  openLink,
  ReplaceInput,
  type SelectionOptions,
  setLink,
  setTextStyle,
  type TextStyleState,
  toggleInlineFormat,
  useFind,
  useLinkSearch,
  useTextColors,
} from 'heroui-editor';
import { $getSelection } from 'heroui-editor/runtime';
import { editor, show } from './your-app.ts';

export function format() {
  // #region toggleInlineFormat
  toggleInlineFormat(editor, 'bold');
  // #endregion
  // #region InlineFormat
  const formats: InlineFormat[] = ['bold', 'italic', 'code'];
  for (const format of formats) toggleInlineFormat(editor, format);
  // #endregion
  // #region clearInlineFormatting
  clearInlineFormatting(editor);
  // #endregion
  // #region setTextStyle
  setTextStyle(editor, { color: 'var(--accent)' });
  // #endregion
  // #region TextStyleState
  const plain: TextStyleState = {
    fontFamily: '',
    fontSize: '',
    color: '',
    backgroundColor: '',
  };
  setTextStyle(editor, plain);
  // #endregion
  // #region fontFamilies
  setTextStyle(editor, { fontFamily: fontFamilies[1].id });
  // #endregion
}

// #region useTextColors ColorOption
export function TextColors() {
  const { textOptions, setColor } = useTextColors();
  return textOptions.map(({ value, label }) => (
    <button key={value} type="button" onClick={() => setColor(value)}>
      {label}
    </button>
  ));
}
// #endregion

export function links() {
  // #region setLink SelectionOptions
  const words: SelectionOptions = { selection: editor.read($getSelection) };
  setLink(editor, 'https://example.com', words);
  // #endregion
  // #region normalizeUrl
  show(normalizeUrl('javascript:alert(1)')); // an empty string
  // #endregion
  // #region isWebUrl
  show(isWebUrl('https://example.com')); // true
  // #endregion
  // #region openLink
  const isOpen = openLink(editor);
  // #endregion
  return isOpen;
}

// #region LinkPanel LinkPanelProps LinkPanelState
export const editorWithLinkCard = (
  <Editor>
    <LinkPanel opensOnHover>
      {({ url, remove }) => (
        <div className="flex gap-2 bg-overlay p-2">
          {url}
          <button type="button" onClick={remove}>
            Remove
          </button>
        </div>
      )}
    </LinkPanel>
  </Editor>
);
// #endregion

// #region LinkSearch LinkTarget
const pages: LinkTarget[] = [{ url: '/pricing', title: 'Pricing' }];
const searchPages: LinkSearch = (query) =>
  pages.filter(({ title }) => title.includes(query));
// #endregion

// #region useLinkSearch
export function PagePicker() {
  const { query, setQuery, results } = useLinkSearch(searchPages);
  return (
    <>
      <input value={query} onChange={(event) => setQuery(event.target.value)} />
      {results.map(({ url, title }) => (
        <button key={url} type="button" onClick={() => setLink(editor, url)}>
          {title}
        </button>
      ))}
    </>
  );
}
// #endregion

export function find() {
  // #region openFind
  openFind(editor, { replace: true });
  // #endregion
  // #region closeFind
  closeFind(editor);
  // #endregion
}

// #region FindPanel FindPanelProps
const findPanel = (
  <FindPanel side="top">
    <FindInput />
    <ReplaceInput />
  </FindPanel>
);
export const editorWithOwnFind = <Editor findPanel={findPanel} />;
// #endregion

// #region useFind FindState
export function MatchCount() {
  const { index, count, next } = useFind();
  return (
    <button type="button" onClick={next}>
      {count === 0 ? 'No matches' : `${index + 1} of ${count}`}
    </button>
  );
}
// #endregion

// #region FindResult
export function MatchList() {
  const { results, goTo } = useFind();
  return results(20).map(({ index, before, match, after }: FindResult) => (
    <button key={index} type="button" onClick={() => goTo(index)}>
      {before}
      <mark>{match}</mark>
      {after}
    </button>
  ));
}
// #endregion

// #region FindInput
export const findField = <FindInput className="w-64" />;
// #endregion

// #region ReplaceInput
export const replaceField = <ReplaceInput className="w-64" />;
// #endregion

// #region EditorFindPanel
export const findBar = <EditorFindPanel />;
// #endregion
