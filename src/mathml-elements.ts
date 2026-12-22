import { createElement, type ReactNode } from 'react';

const entities: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#x27': "'",
};

const decode = (text: string) =>
  text.replace(/&(amp|lt|gt|quot|#x27);/g, (_, name) => entities[name]);

/** The only CSS KaTeX writes into MathML. React takes it as an object. */
const styleNames: Record<string, string> = {
  border: 'border',
  color: 'color',
  'text-shadow': 'textShadow',
};

function styleObject(css: string): Record<string, string> {
  const style: Record<string, string> = {};
  for (const part of css.split(';')) {
    const colon = part.indexOf(':');
    const name = part.slice(0, Math.max(colon, 0)).trim();
    if (Object.hasOwn(styleNames, name))
      style[styleNames[name]] = part.slice(colon + 1).trim();
  }
  return style;
}

function readProps(source: string): Record<string, unknown> {
  const props: Record<string, unknown> = {};
  for (const [, name, value] of source.matchAll(/([\w:-]+)\s*="([^"]*)"/g)) {
    if (/^on/i.test(name)) continue;
    if (name === 'style') props.style = styleObject(decode(value));
    else props[name === 'class' ? 'className' : name] = decode(value);
  }
  return props;
}

const mathTag = /^(?:math|semantics|annotation|span|m[a-z]+)$/;

/**
 * React elements for KaTeX's MathML string. Building elements, not markup,
 * keeps raw HTML out of the page. Only tags KaTeX writes are accepted.
 */
export function mathmlElements(markup: string): ReactNode {
  interface Open {
    tag: string;
    props: Record<string, unknown>;
    children: ReactNode[];
  }
  const root: Open = { tag: '', props: {}, children: [] };
  const stack: Open[] = [root];
  let read = 0;
  for (const match of markup.matchAll(
    /<(\/?)([a-z]+)((?:\s+[\w:-]+\s*="[^"]*")*)\s*(\/?)>|[^<]+/g
  )) {
    const [part, closing, tag, attributes, empty] = match;
    // Markup the pattern skipped is markup we do not understand.
    if (match.index !== read) return null;
    read += part.length;
    const parent = stack[stack.length - 1];
    if (!tag) parent.children.push(decode(part));
    else if (!mathTag.test(tag)) return null;
    else if (closing) {
      const done = stack.pop();
      const outer = stack.at(-1);
      if (!done || !outer || done.tag !== tag) return null;
      outer.children.push(createElement(tag, done.props, ...done.children));
    } else if (empty)
      parent.children.push(createElement(tag, readProps(attributes)));
    else stack.push({ tag, props: readProps(attributes), children: [] });
  }
  return read === markup.length && stack.length === 1 ? root.children[0] : null;
}
