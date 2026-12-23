/**
 * Finds the elements a locator describes, from inside the page. The functions
 * travel there as text, so they only use one another and the page.
 */

function isSeen(element) {
  const box = element.getBoundingClientRect();
  const { visibility } = getComputedStyle(element);
  return box.width > 0 && box.height > 0 && visibility !== 'hidden';
}

/** What a screen reader could reach. */
function isExposed(element) {
  return (
    !element.closest('[aria-hidden=true]') &&
    getComputedStyle(element).visibility !== 'hidden' &&
    element.getClientRects().length > 0
  );
}

function nameOf(element) {
  const ids = element.getAttribute('aria-labelledby')?.split(/\s+/) ?? [];
  const labels = ids.map((id) => document.getElementById(id)?.textContent);
  const name =
    labels.join(' ').trim() ||
    element.getAttribute('aria-label') ||
    element.getAttribute('alt') ||
    [...(element.labels ?? [])].map((label) => label.textContent).join(' ') ||
    element.textContent ||
    element.getAttribute('title') ||
    element.getAttribute('placeholder') ||
    '';
  return name.replace(/\s+/g, ' ').trim();
}

function saysSo(said, wanted, exact) {
  if (wanted === undefined || wanted === null) return true;
  if (typeof wanted === 'object')
    return new RegExp(wanted.source, wanted.flags).test(said);
  return exact
    ? said === wanted
    : said.toLowerCase().includes(wanted.toLowerCase());
}

function within(roots, css) {
  const found = roots.flatMap((root) => [...root.querySelectorAll(css)]);
  return [...new Set(found)].sort((a, b) =>
    a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
  );
}

function byRole(roots, { role, name, exact }) {
  const native = {
    button: 'button,summary',
    checkbox: 'input[type=checkbox]',
    img: 'img',
    textbox: 'textarea,input:not([type]),input[type=text],input[type=url]',
    dialog: 'dialog',
    complementary: 'aside',
    region: 'section[aria-label],section[aria-labelledby]',
    search: 'search',
    navigation: 'nav',
    heading: 'h1,h2,h3,h4,h5,h6',
    link: 'a[href]',
  };
  const css = `[role=${role}],:is(${native[role] ?? 'none'}):not([role])`;
  return within(roots, css).filter(
    (element) => isExposed(element) && saysSo(nameOf(element), name, exact)
  );
}

/** The innermost elements that have the whole text. */
function byText(roots, { text, exact }) {
  const hits = within(roots, 'body *').filter(
    (element) =>
      !element.matches('script,style') &&
      saysSo(element.textContent.replace(/\s+/g, ' ').trim(), text, exact)
  );
  return hits.filter(
    (element) =>
      !hits.some((other) => other !== element && element.contains(other))
  );
}

function find(steps, start) {
  return steps.reduce((found, step) => {
    if (step.css) return within(found, step.css);
    if (step.role) return byRole(found, step);
    if (step.text) return byText(found, step);
    if (step.has)
      return found.filter((element) => find(step.has, [element]).length > 0);
    if (step.and) {
      const others = find(step.and, start);
      return found.filter((element) => others.includes(element));
    }
    if (step.or) return found.concat(find(step.or, start));
    const element = found.at(step.at);
    return element ? [element] : [];
  }, start);
}

function boxOf(element) {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}

/** Where to press the element, once it is still and nothing covers it. */
async function placeToPress(element, position) {
  if (!element || !isSeen(element) || element.disabled) return null;
  const { y, height } = boxOf(element);
  if (y < 0 || y + height > innerHeight)
    element.scrollIntoView({ block: 'nearest' });
  const before = boxOf(element);
  await new Promise((next) => {
    requestAnimationFrame(() => requestAnimationFrame(next));
  });
  const now = boxOf(element);
  if (Object.keys(now).some((side) => now[side] !== before[side])) return null;
  const place = {
    x: now.x + (position?.x ?? now.width / 2),
    y: now.y + (position?.y ?? now.height / 2),
  };
  const top = document.elementFromPoint(place.x, place.y);
  return top && (element.contains(top) || top.contains(element)) ? place : null;
}

function fill(element, value) {
  const proto = Object.getPrototypeOf(element);
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Does one thing with what the locator finds. */
function perform(steps, action, value) {
  const found = find(steps, [document]);
  const [element] = found;
  const actions = {
    attached: () => Boolean(element),
    detached: () => !element,
    count: () => found.length,
    visible: () => found.some(isSeen),
    hidden: () => !found.some(isSeen),
    innerText: () => element.innerText,
    inputValue: () => element.value,
    attribute: () => element.getAttribute(value),
    box: () => boxOf(element),
    focus: () => element.focus(),
    fill: () => fill(element, value),
    target: () => placeToPress(element, value),
  };
  return actions[action]();
}

/** Everything above as text, to put in front of a script. */
export const finder = [
  isSeen,
  isExposed,
  nameOf,
  saysSo,
  within,
  byRole,
  byText,
  find,
  boxOf,
  placeToPress,
  fill,
  perform,
].join('\n');
