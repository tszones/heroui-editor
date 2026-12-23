import { isValidElement, type ReactNode } from 'react';
import { kebab } from './text-style-policy.ts';

const voidTags = new Set(['br', 'hr', 'img', 'input', 'col']);

const renamed: Record<string, string> = {
  className: 'class',
  htmlFor: 'for',
  defaultChecked: 'checked',
};

const escapes: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
};
const escape = (text: string) => text.replace(/[&<>"']/g, (c) => escapes[c]);

/** SVG presentation attributes are the only camelCase names that need dashes. */
function attributeName(name: string): string {
  if (Object.hasOwn(renamed, name)) return renamed[name];
  return /^(?:stroke|fill|clip|font|text)[A-Z]/.test(name)
    ? kebab(name)
    : name === 'viewBox'
      ? name
      : name.toLowerCase();
}

/** Numbers React writes without `px`. */
const unitless =
  /^(?:animationIterationCount|aspectRatio|borderImage(?:Outset|Slice|Width)|columnCount|columns|flex(?:Grow|Shrink)?|fontWeight|grid(?:Area|(?:Row|Column)(?:Start|End)?)|(?:Webkit)?[lL]ineClamp|lineHeight|opacity|order|orphans|scale|stroke(?:Dasharray|Dashoffset|Miterlimit|Width)|tabSize|widows|zIndex|zoom|(?:fill|flood|stop|stroke)Opacity)$/;

function styleText(style: Record<string, unknown>): string {
  return Object.entries(style)
    .filter(([, value]) => value != null && value !== '')
    .map(([name, value]) => {
      const property = name.startsWith('--') ? name : kebab(name);
      const isLength =
        typeof value === 'number' &&
        value !== 0 &&
        !name.startsWith('--') &&
        !unitless.test(name);
      return `${property}:${value}${isLength ? 'px' : ''}`;
    })
    .join(';');
}

const addresses = /^(?:href|xlink:href|src|poster|data|action|formaction)$/;

/** Browsers skip these in front of the scheme, and the last three everywhere. */
// biome-ignore lint/suspicious/noControlCharactersInRegex: browsers do the same.
const skipped = /^[\u0000-\u0020]+|[\t\n\r]/g;
const runsCode = (value: unknown) =>
  /^(?:(?:java|vb)script:|data:(?:text\/(?:html|xml)|application\/(?:xhtml\+)?xml))/i.test(
    String(value).replace(skipped, '')
  );

/** Fields of a document may be spread into an element. React refuses the same. */
const isAttribute = (name: string) =>
  /^[a-z_][\w:.-]*$/i.test(name) && !/^on/i.test(name);

function attribute(name: string, value: unknown): string {
  if (name === 'style') {
    const css = styleText(value as Record<string, unknown>);
    return css ? ` style="${escape(css)}"` : '';
  }
  const label = attributeName(name);
  if (!isAttribute(name)) return '';
  if (addresses.test(label) && runsCode(value)) return '';
  const spelled = /^(?:aria|data)-/.test(name);
  if (value === true) return spelled ? ` ${label}="true"` : ` ${label}=""`;
  if (value === false && !spelled) return '';
  return ` ${label}="${escape(String(value))}"`;
}

type Props = Record<string, unknown> & { children?: ReactNode };

interface Wrapper {
  render?: (props: Props, ref: null) => ReactNode;
  type?: (props: Props) => ReactNode;
}

function hostElement(tag: string, props: Props): string {
  if (!/^[a-z][a-z0-9-]*$/i.test(tag)) return elementsToHtml(props.children);
  let attributes = '';
  for (const [name, value] of Object.entries(props)) {
    if (name === 'children' || name === 'ref' || value == null) continue;
    if (typeof value !== 'function') attributes += attribute(name, value);
  }
  if (voidTags.has(tag)) return `<${tag}${attributes}/>`;
  return `<${tag}${attributes}>${elementsToHtml(props.children)}</${tag}>`;
}

/**
 * Turns the reader's elements into HTML without `react-dom/server`, which
 * Next.js refuses inside server components and route handlers. Components
 * must be plain functions: hooks have nothing to run in here.
 */
export function elementsToHtml(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string') return escape(node);
  if (typeof node === 'number' || typeof node === 'bigint') return String(node);
  if (Array.isArray(node)) return node.map(elementsToHtml).join('');
  if (!isValidElement<Props>(node)) return '';
  const { type, props } = node;
  if (typeof type === 'string') return hostElement(type, props);
  if (typeof type === 'function')
    return elementsToHtml((type as (props: Props) => ReactNode)(props));
  // forwardRef and memo wrap the function that renders; a fragment has none.
  const wrapper: Wrapper = Object(type);
  if (wrapper.render) return elementsToHtml(wrapper.render(props, null));
  if (wrapper.type) return elementsToHtml(wrapper.type(props));
  return elementsToHtml(props.children);
}
