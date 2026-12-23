import {
  type ExportOptions,
  exportEditedMarkdown,
  exportHtml,
  exportHtmlSource,
  exportMarkdown,
  exportText,
  headingAnchors,
  importHtml,
  importMarkdown,
  type MarkdownExportOptions,
  type MarkdownImportOptions,
  markdownTransformers,
} from 'heroui-editor';
import {
  fromQuill,
  type MigrationNote,
  type MigrationOptions,
  type QuillDelta,
} from 'heroui-editor/migrate';
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
} from 'heroui-editor/runtime';
import { editor, save, show } from './your-app.ts';

export function exports() {
  // #region exportHtml
  save(exportHtml(editor));
  // #endregion
  // #region exportMarkdown
  save(exportMarkdown(editor));
  // #endregion
  // #region exportEditedMarkdown
  save(exportEditedMarkdown(editor, '# Hello\n\n* From a file.\n'));
  // #endregion
  // #region MarkdownExportOptions
  const withImageSizes: MarkdownExportOptions = { images: 'html' };
  save(exportMarkdown(editor, withImageSizes));
  // #endregion
  // #region exportText
  save(exportText(editor));
  // #endregion
  // #region exportHtmlSource
  show(exportHtmlSource(editor));
  // #endregion
  // #region ExportOptions
  const withoutSuggestions: ExportOptions = { pending: 'baseline' };
  save(exportHtml(editor, withoutSuggestions));
  // #endregion
}

export function imports() {
  // #region importHtml
  importHtml(editor, '<h1>Hello</h1><p>From your CMS.</p>');
  // #endregion
  // #region importMarkdown
  importMarkdown(editor, '# Hello\n\nFrom a file.');
  // #endregion
  // #region MarkdownImportOptions
  const withoutSettings: MarkdownImportOptions = { frontMatter: false };
  importMarkdown(editor, '---\ntitle: Hello\n---\n\nText.', withoutSettings);
  // #endregion
  // #region markdownTransformers $convertToMarkdownString $convertFromMarkdownString
  const rules = markdownTransformers.filter(
    ({ type }) => type !== 'text-match'
  );
  editor.update(() => $convertFromMarkdownString('[Not a link](/a)', rules));
  save(editor.read(() => $convertToMarkdownString(rules)));
  // #endregion
}

export function anchors() {
  // #region headingAnchors
  show(headingAnchors(['Setup', 'Usage', 'Setup'])); // setup, usage, setup-2
  // #endregion
}

export function migrate() {
  // #region fromQuill QuillDelta QuillOp MigrationResult
  const old: QuillDelta = { ops: [{ insert: 'Hello\n' }] };
  const { state, notes } = fromQuill(old);
  save(state);
  // #endregion
  // #region MigrationNote MigrationFeature MigrationReason
  const lostPictures = notes.filter(
    ({ feature, result }: MigrationNote) =>
      feature === 'image' && result === 'removed'
  );
  // #endregion
  // #region MigrationOptions
  const options: MigrationOptions = {
    resolveUrl: (url) => url.replace('old.example.com', 'cdn.example.com'),
  };
  save(fromQuill(old, options).state);
  // #endregion
  return lostPictures;
}
