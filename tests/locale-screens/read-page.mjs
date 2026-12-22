/** Runs in the page: which labels are on it, and which text does not fit. */
export function readPage() {
  const visible = (node) => {
    const box = node.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && node.checkVisibility();
  };
  const shown = new Set();
  const add = (value) => {
    const text = value?.replace(/[\u2066-\u2069]/g, '').trim();
    if (text) shown.add(text);
  };
  const nodes = [...document.body.querySelectorAll('*')].filter(visible);
  for (const node of nodes) {
    for (const name of [
      'aria-label',
      'placeholder',
      'data-placeholder',
      'title',
    ])
      add(node.getAttribute(name));
    add(node.placeholder);
    for (const child of node.childNodes)
      if (child.nodeType === Node.TEXT_NODE) add(child.data);
    if (node.childElementCount < 4) add(node.textContent);
  }
  const all = [...shown];
  // A label with a value in it is found by the text around the value.
  const matches = (label) => {
    if (!label.includes('{')) return shown.has(label);
    const parts = label.split(/\{[^{}]*\}/).filter((part) => part.trim());
    return (
      parts.length > 0 &&
      all.some((text) => parts.every((part) => text.includes(part)))
    );
  };
  const labels = Object.entries(window.labels).flatMap(([group, entries]) =>
    Object.entries(entries).map(([key, text]) => ({
      key: `${group}.${key}`,
      english: window.english[group]?.[key] ?? '',
      text,
      seen: matches(text),
    }))
  );
  const cut = [];
  for (const node of nodes) {
    const text = node.innerText?.trim();
    if (!text || node.closest('[contenteditable=true]')) continue;
    const style = getComputedStyle(node);
    const own = [...node.childNodes].some(
      (child) => child.nodeType === Node.TEXT_NODE && child.data.trim()
    );
    if (!own || style.clipPath !== 'none' || style.clip !== 'auto') continue;
    const box = node.getBoundingClientRect();
    if (box.width < 3) continue;
    const why =
      node.scrollWidth > node.clientWidth + 1 && style.overflowX !== 'visible'
        ? 'cut off'
        : box.left < -1 || box.right > innerWidth + 1
          ? 'outside the window'
          : null;
    const scrolls = node.closest('[role=toolbar], [data-scroll]');
    if (why && !(scrolls && why !== 'cut off'))
      cut.push(`${why}: ${text.slice(0, 80)}`);
  }
  return { labels, cut: [...new Set(cut)] };
}
