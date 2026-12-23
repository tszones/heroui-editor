type Values = Record<string, string>;

/** Puts back one property at a time: the app may change others meanwhile. */
function setStyles({ style }: HTMLElement, values: Values): () => void {
  const undo = Object.entries(values).map(([name, value]) => {
    const before = style.getPropertyValue(name);
    const priority = style.getPropertyPriority(name);
    style.setProperty(name, value, 'important');
    return () => {
      // A dialog that closed meanwhile has already unlocked the page.
      if (style.getPropertyPriority(name) === 'important')
        style.setProperty(name, before, priority);
    };
  });
  return () => {
    for (const restore of undo) restore();
  };
}

/** Without transitions, or the page would animate there and back. */
export function overrideStyles(
  overrides: readonly (readonly [HTMLElement, Values])[]
): () => void {
  const still = overrides.map(([element]) =>
    setStyles(element, { transition: 'none' })
  );
  const undo = overrides.map(([element, values]) => setStyles(element, values));
  return () => {
    for (const restore of undo) restore();
    // The styles have to apply before transitions work again.
    document.documentElement.getBoundingClientRect();
    for (const restore of still) restore();
  };
}

/** Any of these on a parent would hold or clip an element that is `fixed`. */
const holding: Values = {
  transform: 'none',
  translate: 'none',
  rotate: 'none',
  scale: 'none',
  perspective: 'none',
  filter: 'none',
  'backdrop-filter': 'none',
  'clip-path': 'none',
  contain: 'none',
  'container-type': 'normal',
  'content-visibility': 'visible',
  'will-change': 'auto',
};

function release(parent: HTMLElement): readonly [HTMLElement, Values] {
  const computed = getComputedStyle(parent);
  const held = Object.entries(holding).filter(([name, free]) => {
    const value = computed.getPropertyValue(name);
    return value !== '' && value !== free;
  });
  return [parent, Object.fromEntries(held)];
}

/**
 * Leaves only the frame. The rest of the page can be neither seen, scrolled
 * nor reached with Tab. What opens later, such as a menu of HeroUI or a dialog
 * of the app, is above the frame as it is on any page.
 */
export function quietPage(frame: HTMLElement): () => void {
  const page = document.documentElement;
  const overrides: (readonly [HTMLElement, Values])[] = [
    // Some pages keep an empty strip where the scrollbar was.
    [page, { overflow: 'hidden', 'scrollbar-gutter': 'auto' }],
  ];
  const silenced: HTMLElement[] = [];
  for (
    let element = frame;
    element.parentElement && element !== document.body;
    element = element.parentElement
  ) {
    for (const sibling of element.parentElement.children) {
      // An empty element may be where the app puts its dialogs.
      if (sibling === element || !(sibling instanceof HTMLElement)) continue;
      const isEmpty = !sibling.hasChildNodes() && sibling.offsetHeight === 0;
      if (isEmpty || sibling.inert) continue;
      silenced.push(sibling);
      overrides.push([sibling, { opacity: '0' }]);
    }
    overrides.push(release(element.parentElement));
  }
  const restore = overrideStyles(overrides);
  for (const element of silenced) element.inert = true;
  return () => {
    for (const element of silenced) element.inert = false;
    restore();
  };
}
