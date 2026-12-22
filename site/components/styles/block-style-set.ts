import type { BlockStyles } from 'heroui-editor';
import { asideCallout } from '../../registry/callout-aside.tsx';
import { bannerCallout } from '../../registry/callout-banner.tsx';
import { labelCallout } from '../../registry/callout-label.tsx';
import { softCallout } from '../../registry/callout-soft.tsx';
import { titledCallout } from '../../registry/callout-titled.tsx';
import { boardCheck } from '../../registry/check-board.tsx';
import { plainCheck } from '../../registry/check-plain.tsx';
import { progressCheck } from '../../registry/check-progress.tsx';
import { bareCode } from '../../registry/code-bare.tsx';
import { diffCode } from '../../registry/code-diff.tsx';
import { filenameCode } from '../../registry/code-filename.tsx';
import { plainCode } from '../../registry/code-plain.tsx';
import { resultCode } from '../../registry/code-result.tsx';
import { tabsCode } from '../../registry/code-tabs.tsx';
import { terminalCode } from '../../registry/code-terminal.tsx';
import { boxCollapsible } from '../../registry/collapsible-box.tsx';
import { previewCollapsible } from '../../registry/collapsible-preview.tsx';
import { questionCollapsible } from '../../registry/collapsible-question.tsx';
import { lineDivider } from '../../registry/divider-line.tsx';
import { pageDivider } from '../../registry/divider-page.tsx';
import { titleDivider } from '../../registry/divider-title.tsx';
import { buttonEmbed } from '../../registry/embed-button.tsx';
import { cardEmbed } from '../../registry/embed-card.tsx';
import { rowEmbed } from '../../registry/embed-row.tsx';
import { figureImage } from '../../registry/image-figure.tsx';
import { plainImage } from '../../registry/image-plain.tsx';
import { sideImage } from '../../registry/image-side.tsx';
import { cardsNumber } from '../../registry/number-cards.tsx';
import { plainNumber } from '../../registry/number-plain.tsx';
import { stepsNumber } from '../../registry/number-steps.tsx';
import { cardQuote } from '../../registry/quote-card.tsx';
import { centerQuote } from '../../registry/quote-center.tsx';
import { lineQuote } from '../../registry/quote-line.tsx';
import { cardRowsTable } from '../../registry/table-card-rows.tsx';
import { cardWallTable } from '../../registry/table-card-wall.tsx';
import { focusTable } from '../../registry/table-focus.tsx';
import { gridTable } from '../../registry/table-grid.tsx';
import { linesTable } from '../../registry/table-lines.tsx';
import { threeLineTable } from '../../registry/table-three-line.tsx';
import { zebraTable } from '../../registry/table-zebra.tsx';

/** Every copyable block style, so each sample can switch to its neighbors. */
export const allBlockStyles = {
  table: [
    gridTable,
    linesTable,
    zebraTable,
    focusTable,
    cardRowsTable,
    threeLineTable,
    cardWallTable,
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
  callout: [
    softCallout,
    titledCallout,
    labelCallout,
    bannerCallout,
    asideCallout,
  ],
  quote: [lineQuote, centerQuote, cardQuote],
  check: [plainCheck, progressCheck, boardCheck],
  number: [plainNumber, stepsNumber, cardsNumber],
  divider: [lineDivider, titleDivider, pageDivider],
  collapsible: [boxCollapsible, questionCollapsible, previewCollapsible],
  image: [plainImage, figureImage, sideImage],
  embed: [cardEmbed, rowEmbed, buttonEmbed],
} satisfies BlockStyles;
