/** Runs in the page: the keys pressed and the words a screen reader gets. */
export function drawOverlay() {
  if (window.top !== window) return;
  window.pointerEvents = 0;
  addEventListener('pointerdown', () => window.pointerEvents++, true);
  const styles = `
    :host { position: fixed; inset: auto 0 0; z-index: 2147483647; pointer-events: none;
      font: 500 17px/24px system-ui, 'Microsoft YaHei', sans-serif; color: #fff; }
    div { display: grid; grid-template-columns: 15rem 1fr 1fr; gap: 24px; align-items: center;
      height: 76px; box-sizing: border-box; padding: 0 28px; background: #18181b; }
    small { display: block; font-size: 13px; line-height: 18px; color: #a1a1aa; }
    b { display: block; font-weight: 500; white-space: nowrap; overflow: hidden;
      text-overflow: ellipsis; min-height: 24px; }`;
  const mount = () => {
    const host = document.createElement('aside');
    host.setAttribute('aria-hidden', 'true');
    const shade = host.attachShadow({ mode: 'open' });
    const bar = document.createElement('div');
    const cells = Object.entries({
      step: '步骤',
      keys: '按键',
      said: '读屏播报',
    }).map(([id, name]) => {
      const cell = document.createElement('span');
      const label = document.createElement('small');
      const words = document.createElement('b');
      label.textContent = name;
      words.id = id;
      cell.append(label, words);
      return cell;
    });
    const sheet = document.createElement('style');
    sheet.textContent = styles;
    bar.append(...cells);
    shade.append(sheet, bar);
    const show = (id, words) => {
      shade.getElementById(id).textContent = words;
    };
    window.recording = show;
    // A modal hides what is beside it, so stay out of the app's own box.
    document.documentElement.append(host);
    const regions = '[data-editor-announcer], [role=status], [role=alert]';
    new MutationObserver((changes) => {
      for (const { target } of changes) {
        const element =
          target instanceof Element ? target : target.parentElement;
        const words = element?.closest(regions)?.textContent;
        if (words?.replace('\u200b', '').trim()) show('said', words);
      }
    }).observe(document.body, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  };
  addEventListener('DOMContentLoaded', mount);
}
