import {
  DocumentReader,
  documentExcerpt,
  documentOutline,
  documentStats,
  type EmailOptions,
  type EmailQuote,
  type ExcerptOptions,
  loadReaderFeatures,
  type PendingExportMode,
  type ReaderBlockProps,
  type ReaderDiagramProps,
  type ReaderInput,
  type ReaderLightboxProps,
  type ReaderMessages,
  type ReaderOptions,
  renderDocumentHtml,
  renderEmailHtml,
  renderEmailText,
} from 'heroui-editor/reader';
import { highlightCode } from 'heroui-editor/reader/code';
import { ImageLightbox } from 'heroui-editor/reader/lightbox';
import { renderMath } from 'heroui-editor/reader/math';
import { MermaidDiagram } from 'heroui-editor/reader/mermaid';
import { save, show } from './your-app.ts';

// #region DocumentReader DocumentReaderProps ReaderInput
export function Article({ content }: { content: ReaderInput }) {
  return <DocumentReader document={content} lang="en" />;
}
// #endregion

// #region ReaderBlockProps ReaderNode
function Figure({ original, id }: ReaderBlockProps) {
  return <figure id={id}>{original}</figure>;
}

export function ArticleWithFigures({ content }: { content: ReaderInput }) {
  return <DocumentReader document={content} components={{ image: Figure }} />;
}
// #endregion

// #region loadReaderFeatures ReaderFeatures
export async function ArticlePage({ content }: { content: ReaderInput }) {
  const features = await loadReaderFeatures(content);
  return <DocumentReader document={content} {...features} />;
}
// #endregion

// #region highlightCode CodeToken
export function ArticleWithCode({ content }: { content: ReaderInput }) {
  return <DocumentReader document={content} highlight={highlightCode} />;
}
// #endregion

// #region renderMath
export function ArticleWithMath({ content }: { content: ReaderInput }) {
  return <DocumentReader document={content} math={renderMath} />;
}
// #endregion

// #region MermaidDiagram
export function ArticleWithDiagrams({ content }: { content: ReaderInput }) {
  return <DocumentReader document={content} diagram={MermaidDiagram} />;
}
// #endregion

// #region ReaderDiagramProps
export function DiagramSource({ source, label }: ReaderDiagramProps) {
  return (
    <figure>
      <pre>{source}</pre>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
// #endregion

// #region ImageLightbox
export function ArticleWithPictures({ content }: { content: ReaderInput }) {
  return <DocumentReader document={content} lightbox={ImageLightbox} />;
}
// #endregion

// #region ReaderLightboxProps
/** Your own component for the `lightbox` option. */
export function PictureWithTitle({ alt, children }: ReaderLightboxProps) {
  return <span title={alt}>{children}</span>;
}
// #endregion

// #region ReaderMessages
const messages: ReaderMessages = { code: { copy: 'Kopieren' } };

export function GermanArticle({ content }: { content: ReaderInput }) {
  return <DocumentReader document={content} lang="de" messages={messages} />;
}
// #endregion

export function strings(content: ReaderInput) {
  // #region renderDocumentHtml
  save(renderDocumentHtml(content));
  // #endregion
  // #region ReaderOptions
  const options: ReaderOptions = { lang: 'en', idPrefix: 'post-7-' };
  save(renderDocumentHtml(content, options));
  // #endregion
  // #region documentExcerpt
  const description = documentExcerpt(content);
  // #endregion
  // #region ExcerptOptions
  const forCards: ExcerptOptions = { length: 80 };
  show(documentExcerpt(content, forCards));
  // #endregion
  // #region documentStats DocumentReadingStats
  const { minutes } = documentStats(content);
  // #endregion
  // #region PendingExportMode
  const beforeReview: PendingExportMode = 'baseline';
  show(documentStats(content, { pending: beforeReview }).words);
  // #endregion
  return { description, minutes };
}

// #region documentOutline DocumentOutlineEntry
export function Contents({ content }: { content: ReaderInput }) {
  return documentOutline(content).map(({ id, text }) => (
    <a key={id} href={`#${id}`}>
      {text}
    </a>
  ));
}
// #endregion

export function mail(content: ReaderInput) {
  // #region EmailQuote
  const quote: EmailQuote = {
    intro: 'On May 3, Aiko Sato wrote:',
    text: 'Hi, one cable is missing.',
  };
  // #endregion
  // #region EmailOptions
  const options: EmailOptions = { signature: 'Mina Park\nLamp & Co.', quote };
  // #endregion
  // #region renderEmailHtml
  const html = renderEmailHtml(content, options);
  // #endregion
  // #region renderEmailText
  const text = renderEmailText(content, options);
  // #endregion
  save({ html, text });
}
