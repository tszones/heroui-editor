/**
 * Tells whole blocks from selected text, which can hold the same paragraphs.
 * It is part of the HTML, because some clipboards drop custom formats.
 */
export const WHOLE_BLOCKS = '<!--heroui-editor-blocks-->';

export const holdsWholeBlocks = (data: DataTransfer): boolean =>
  data.getData('text/html').includes(WHOLE_BLOCKS);
