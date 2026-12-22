/** Role and name of what has the keyboard, like "button Bold". */
export function focused(t) {
  return t.page.evaluate(() => {
    const { activeElement: element, body } = document;
    if (!element || element === body) return 'nothing';
    const byTag = { BUTTON: 'button', A: 'link', INPUT: 'textbox' };
    const role =
      element.getAttribute('role') ??
      byTag[element.tagName] ??
      element.tagName.toLowerCase();
    const name =
      element.getAttribute('aria-label') ??
      element.labels?.[0]?.textContent ??
      element.innerText;
    return `${role} ${name.trim()}`;
  });
}

/** Whether the focused element has a visible ring. */
export function hasRing(t) {
  return t.page.evaluate(() => {
    const style = getComputedStyle(document.activeElement);
    const outline =
      style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth);
    return outline > 0 || / 0px 0px 0px [1-9]/.test(` ${style.boxShadow}`);
  });
}

/** Starts noting everything the page announces. `said` returns and forgets. */
export async function listen(t) {
  await t.page.evaluate(() => {
    const regions =
      '[aria-live]:not([aria-live=off]), [role=status], [role=alert], output:not([aria-live=off])';
    window.announced = [];
    const read = (region) => {
      const text = region?.textContent.replace('\u200b', '').trim();
      if (text) window.announced.push(text);
    };
    new MutationObserver((changes) => {
      const live = changes.map(({ target }) =>
        (target instanceof Element ? target : target.parentElement)?.closest(
          regions
        )
      );
      for (const region of new Set(live)) read(region);
    }).observe(document, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
}

export function said(t) {
  return t.page.evaluate(() => window.announced.splice(0));
}

/** Presses one key after the other and returns the focus after each. */
export async function walk(t, ...keys) {
  const stops = [];
  for (const key of keys) {
    await t.press(key);
    stops.push(await focused(t));
  }
  return stops;
}
