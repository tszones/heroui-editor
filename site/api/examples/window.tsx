import {
  Editor,
  FullscreenButton,
  type HeadingLevel,
  type HeadingLinkOptions,
  preloadEditor,
  useFullscreen,
} from 'heroui-editor';

// #region useFullscreen FullscreenState
/** Place it inside `<Editor fullscreen>`. */
export function WholeWindow() {
  const screen = useFullscreen();
  return (
    <button type="button" onClick={screen?.toggle}>
      {screen?.isFullscreen ? 'Smaller' : 'Larger'}
    </button>
  );
}
// #endregion

// #region FullscreenButton
export const largeEditor = (
  <Editor fullscreen toolbar={false}>
    <FullscreenButton />
  </Editor>
);
// #endregion

// #region HeadingLevel
const levels: HeadingLevel[] = [2, 3];
export const articleEditor = <Editor headingLevels={levels} />;
// #endregion

// #region HeadingLinkOptions
const links: HeadingLinkOptions = { idPrefix: 'chapter-1-' };
export const linkedEditor = <Editor headingLinks={links} />;
// #endregion

// #region preloadEditor
/** Call it once the page is there, so that it delays nothing. */
export function keepWorkingOffline() {
  requestIdleCallback(() => preloadEditor());
}
// #endregion
