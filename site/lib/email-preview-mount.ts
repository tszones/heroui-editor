const DROPPED_TAGS = new Set([
  'SCRIPT',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'LINK',
  'META',
  'BASE',
  'FORM',
  'STYLE',
]);

const UNSAFE_URL = /^\s*(?:javascript|data|vbscript):/i;

function stripPreviewElement(element: Element) {
  if (DROPPED_TAGS.has(element.tagName)) {
    element.remove();
    return;
  }
  for (const attr of [...element.attributes]) {
    const unsafeName = attr.name.toLowerCase().startsWith('on');
    const unsafeUrl =
      (attr.name === 'href' || attr.name === 'src') &&
      UNSAFE_URL.test(attr.value);
    if (unsafeName || unsafeUrl) element.removeAttribute(attr.name);
  }
}

/** Parse sanitized preview markup into a shadow root without executing it. */
export function mountEmailPreview(shadow: ShadowRoot, markup: string) {
  const parsed = new DOMParser().parseFromString(markup, 'text/html');
  for (const element of [...parsed.querySelectorAll('*')]) {
    stripPreviewElement(element);
  }
  shadow.replaceChildren(...[...parsed.body.childNodes]);
}
