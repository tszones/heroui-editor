import { type BlockStyles, Editor } from 'heroui-editor';
import type { LexicalEditor } from 'lexical';
import { createRoot } from 'react-dom/client';
import { editorMessagesFor } from '../site/i18n/editor-messages.ts';
import { asideCallout } from '../site/registry/callout-aside.tsx';
import { bannerCallout } from '../site/registry/callout-banner.tsx';
import { labelCallout } from '../site/registry/callout-label.tsx';
import { softCallout } from '../site/registry/callout-soft.tsx';
import { titledCallout } from '../site/registry/callout-titled.tsx';
import { boardCheck } from '../site/registry/check-board.tsx';
import { plainCheck } from '../site/registry/check-plain.tsx';
import { progressCheck } from '../site/registry/check-progress.tsx';
import { bareCode } from '../site/registry/code-bare.tsx';
import { diffCode } from '../site/registry/code-diff.tsx';
import { filenameCode } from '../site/registry/code-filename.tsx';
import { plainCode } from '../site/registry/code-plain.tsx';
import { resultCode } from '../site/registry/code-result.tsx';
import { tabsCode } from '../site/registry/code-tabs.tsx';
import { terminalCode } from '../site/registry/code-terminal.tsx';
import { boxCollapsible } from '../site/registry/collapsible-box.tsx';
import { previewCollapsible } from '../site/registry/collapsible-preview.tsx';
import { questionCollapsible } from '../site/registry/collapsible-question.tsx';
import { lineDivider } from '../site/registry/divider-line.tsx';
import { pageDivider } from '../site/registry/divider-page.tsx';
import { titleDivider } from '../site/registry/divider-title.tsx';
import { buttonEmbed } from '../site/registry/embed-button.tsx';
import { cardEmbed } from '../site/registry/embed-card.tsx';
import { rowEmbed } from '../site/registry/embed-row.tsx';
import { figureImage } from '../site/registry/image-figure.tsx';
import { plainImage } from '../site/registry/image-plain.tsx';
import { sideImage } from '../site/registry/image-side.tsx';
import { cardsNumber } from '../site/registry/number-cards.tsx';
import { plainNumber } from '../site/registry/number-plain.tsx';
import { stepsNumber } from '../site/registry/number-steps.tsx';
import { cardQuote } from '../site/registry/quote-card.tsx';
import { centerQuote } from '../site/registry/quote-center.tsx';
import { lineQuote } from '../site/registry/quote-line.tsx';
import { cardRowsTable } from '../site/registry/table-card-rows.tsx';
import { cardWallTable } from '../site/registry/table-card-wall.tsx';
import { focusTable } from '../site/registry/table-focus.tsx';
import { gridTable } from '../site/registry/table-grid.tsx';
import { linesTable } from '../site/registry/table-lines.tsx';
import { threeLineTable } from '../site/registry/table-three-line.tsx';
import { zebraTable } from '../site/registry/table-zebra.tsx';
import './block-styles.css';

declare global {
  interface Window {
    editor: LexicalEditor;
    initialState?: string;
  }
}

const blockStyles: BlockStyles = {
  quote: [lineQuote, centerQuote, cardQuote],
  check: [plainCheck, progressCheck, boardCheck],
  number: [plainNumber, stepsNumber, cardsNumber],
  divider: [lineDivider, titleDivider, pageDivider],
  collapsible: [boxCollapsible, questionCollapsible, previewCollapsible],
  image: [plainImage, figureImage, sideImage],
  embed: [cardEmbed, rowEmbed, buttonEmbed],
  callout: [
    softCallout,
    titledCallout,
    labelCallout,
    bannerCallout,
    asideCallout,
  ],
  table: [
    gridTable,
    linesTable,
    zebraTable,
    cardRowsTable,
    threeLineTable,
    cardWallTable,
    focusTable,
  ],
  code: [
    plainCode,
    filenameCode,
    tabsCode,
    terminalCode,
    diffCode,
    resultCode,
    bareCode,
  ],
};

const query = new URLSearchParams(location.search);
const root = document.getElementById('root');
if (!root) throw new Error('missing root');

createRoot(root).render(
  <Editor
    locale={query.get('locale') ?? 'en'}
    messages={editorMessagesFor(
      query.get('locale') === 'zh-CN' ? 'zh-CN' : 'en'
    )}
    aria-label="Document"
    embeds={query.has('embeds')}
    toolbar={query.has('toolbar')}
    readOnly={query.has('readonly')}
    codeBlockWrap={!query.has('nowrap')}
    blockStyles={query.has('plain') ? undefined : blockStyles}
    defaultValue={
      query.get('state') ? sessionStorage.getItem('state') : undefined
    }
    onEditorReady={(editor) => {
      window.editor = editor;
    }}
  />
);
