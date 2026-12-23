import { blockTypes, cssStyles, inlineStyles } from './draft-html-tags.ts';
import type { DraftBlock, DraftDocument, DraftEntity } from './draft-source.ts';
import { spaces } from './html-inline.ts';
import { type HtmlToken, readStyle, readTokens } from './html-parse.ts';

type OpenTag = Extract<HtmlToken, { kind: 'open' }>;
type Style = { offset: number; length: number; style: string };
type EntityRange = { offset: number; length: number; key: string };
interface Draft extends DraftBlock {
  type: string;
  text: string;
  inlineStyleRanges: Style[];
  entityRanges: EntityRange[];
  align?: string;
  /** A container that says nothing when it is empty. */
  isFrame: boolean;
}
interface Inline {
  tag: string;
  styles: string[];
  entity?: string;
}

const characters = (value: string) => Array.from(value).length;
/** draftjs-to-html writes the word when a setting is missing. */
const written = (value: string | undefined) =>
  value === 'undefined' ? undefined : value;

/**
 * The saved HTML of draftjs-to-html, draft-js-export-html and similar tools as
 * the blocks it was made from. It needs no DOM.
 */
class DraftHtmlReader {
  private blocks: DraftBlock[] = [];
  private entityMap: Record<string, DraftEntity> = {};
  private lists: string[] = [];
  private inline: Inline[] = [];
  private quotes = 0;
  private open: Draft | null = null;
  private skipping = '';

  read(html: string): DraftDocument {
    for (const token of readTokens(html)) {
      if (this.skipping) {
        if (token.kind === 'close' && token.tag === this.skipping)
          this.skipping = '';
      } else if (token.kind === 'text') this.words(token);
      else if (token.kind === 'open') this.enter(token);
      else this.leave(token.tag);
    }
    this.close();
    return { blocks: this.blocks, entityMap: this.entityMap };
  }

  private start(type: string, style?: string, isFrame = false) {
    this.close();
    const css = readStyle(style);
    const isList = type === 'unordered-list-item';
    const isOrdered = isList && this.lists.at(-1) === 'ol';
    this.open = {
      type: isOrdered ? 'ordered-list-item' : type,
      text: '',
      depth: isList ? Math.max(0, this.lists.length - 1) : 0,
      inlineStyleRanges: [],
      entityRanges: [],
      data: css,
      align: css['text-align'],
      isFrame,
    };
  }

  private close() {
    const block = this.open;
    this.open = null;
    if (!block || (block.isFrame && !block.text)) return;
    const { type, depth, data, inlineStyleRanges, entityRanges } = block;
    const text =
      type === 'code-block'
        ? block.text.replace(/\n$/, '')
        : spaces(block.text.replace(/ +$/, ''));
    const ranges = { inlineStyleRanges, entityRanges };
    this.blocks.push({ type, depth, text, data, ...ranges });
  }

  private entity(type: string, data: Record<string, unknown>) {
    const key = String(Object.keys(this.entityMap).length);
    this.entityMap[key] = { type, data };
    return key;
  }

  private add(value: string) {
    if (!this.open) this.start(this.quotes ? 'blockquote' : 'unstyled');
    const block = this.open as Draft;
    const range = { offset: characters(block.text), length: characters(value) };
    block.text += value;
    for (const { styles, entity } of this.inline) {
      for (const style of styles)
        block.inlineStyleRanges.push({ ...range, style });
      if (entity) block.entityRanges.push({ ...range, key: entity });
    }
  }

  private words({ text, raw }: { text: string; raw: string }) {
    if (this.open?.type === 'code-block') return this.add(raw);
    const isStart = !this.open?.text || this.open.text.endsWith('\n');
    const value = isStart ? text.replace(/^ +/, '') : text;
    if (value) this.add(value);
  }

  /** An image or a player. The empty block around it only placed it. */
  private atomic(type: string, { attrs }: OpenTag) {
    const { src, alt, style, width, height } = attrs;
    const css = readStyle(style);
    const alignment = this.open?.text ? undefined : this.open?.align;
    if (!this.open?.text) this.open = null;
    this.close();
    const key = this.entity(type, {
      src,
      alt: written(alt),
      width: written(css.width ?? width),
      height: written(css.height ?? height),
      alignment,
    });
    const entityRanges = [{ offset: 0, length: 1, key }];
    this.blocks.push({ type: 'atomic', text: ' ', entityRanges });
  }

  private enter(token: OpenTag) {
    const { tag, attrs } = token;
    const type = blockTypes[tag];
    if (tag === 'ul' || tag === 'ol') {
      // `<li><ul>` is a deeper list, not an empty item.
      if (this.open?.text === '') this.open = null;
      this.close();
      this.lists.push(tag);
    } else if (type) this.startTag(tag, type, attrs.style);
    else if (tag === 'br') this.add('\n');
    else if (tag === 'hr') {
      this.close();
      this.blocks.push({ type: 'divider' });
    } else if (tag === 'img') this.atomic('IMAGE', token);
    else if (tag === 'iframe') this.atomic('EMBEDDED_LINK', token);
    else if (tag === 'script' || tag === 'style') this.skipping = tag;
    else this.inline.push(this.inlineTag(token));
  }

  private startTag(tag: string, type: string, style?: string) {
    if (tag === 'blockquote') this.quotes++;
    // `<li><p>` and `<blockquote><p>` are one block.
    const outer = this.open;
    if (tag === 'p' && outer?.text === '' && outer.type !== 'unstyled') return;
    const isFrame = /^(?:div|figure|figcaption)$/.test(tag);
    this.start(
      tag === 'p' && this.quotes ? 'blockquote' : type,
      style,
      isFrame
    );
  }

  private inlineTag({ tag, attrs, raw }: OpenTag): Inline {
    const { href, target, title, rel, style, class: name } = attrs;
    const styles: string[] = [];
    if (inlineStyles[tag]) styles.push(inlineStyles[tag]);
    else if (tag !== 'a' && tag !== 'span' && tag !== 'font') styles.push(raw);
    for (const [property, value] of Object.entries(readStyle(style)))
      styles.push(
        cssStyles[property]
          ? `${cssStyles[property]}-${value.replace(/^(\d+)px$/, '$1')}`
          : `${property}: ${value}`
      );
    if (tag !== 'a') return { tag, styles };
    // A hashtag is text that the old editor turned into a link on its own.
    if (name === 'wysiwyg-hashtag') return { tag, styles };
    const entity =
      name === 'wysiwyg-mention'
        ? this.entity('MENTION', {
            url: written(href),
            value: written(attrs['data-value']),
          })
        : this.entity('LINK', { url: href, target, title, rel });
    return { tag, styles, entity };
  }

  private leave(tag: string) {
    if (tag === 'ul' || tag === 'ol') {
      this.close();
      this.lists.pop();
    } else if (blockTypes[tag]) {
      if (tag === 'blockquote') this.quotes = Math.max(0, this.quotes - 1);
      this.close();
    } else {
      const index = this.inline.findLastIndex((one) => one.tag === tag);
      if (index >= 0) this.inline.splice(index, 1);
    }
  }
}

/** draftjs-to-html puts font names in the attribute with their own quotes. */
const repair = (html: string) =>
  html.replace(
    /<span style="([^<>=]*)">/g,
    (_, style: string) => `<span style="${style.replaceAll('"', "'")}">`
  );

export const readDraftHtml = (html: string): DraftDocument =>
  new DraftHtmlReader().read(repair(html));
