import { assert } from './support.mjs';

export async function openMenuFrom(page, block, { touch = false } = {}) {
  if (touch) await block.tap();
  else await block.hover();
  const grip = page
    .getByRole('button', { name: /Block actions|块操作/ })
    .first();
  await grip.waitFor();
  if (touch) await grip.tap();
  else await grip.click();
  const menu = page.getByRole('menu');
  await menu.waitFor();
  await page.waitForTimeout(200);
  return { grip, menu };
}

export async function menuMetrics(page) {
  return page.evaluate(() => {
    const menu = document.querySelector('[role="menu"]');
    const pop = menu?.parentElement;
    if (!menu || !pop) return null;
    const mr = menu.getBoundingClientRect();
    const pr = pop.getBoundingClientRect();
    const items = [...menu.querySelectorAll('[role="menuitem"]')];
    const groups = [...menu.querySelectorAll('[role="group"]')].map((group) => {
      const labelledBy = group.getAttribute('aria-labelledby');
      return labelledBy
        ? (document.getElementById(labelledBy)?.textContent ?? '')
        : '';
    });
    const svgs = items.map((item) => item.querySelector('svg'));
    const iconsSized = svgs.every((svg) => {
      if (!svg) return false;
      const rect = svg.getBoundingClientRect();
      return rect.width >= 14 && rect.height >= 14;
    });
    const labelsInside = items.every((item) => {
      const label = item.querySelector('[data-slot="label"]') ?? item;
      const rect = label.getBoundingClientRect();
      return rect.left >= pr.left - 1 && rect.right <= pr.right + 1;
    });
    const popStyle = getComputedStyle(pop);
    const menuStyle = getComputedStyle(menu);
    return {
      viewport: { width: innerWidth, height: innerHeight },
      menu: { x: mr.x, y: mr.y, width: mr.width, height: mr.height },
      pop: { x: pr.x, y: pr.y, width: pr.width, height: pr.height },
      withinViewport:
        pr.left >= -1 &&
        pr.top >= -1 &&
        pr.right <= innerWidth + 1 &&
        pr.bottom <= innerHeight + 1,
      popCoversMenu:
        mr.left >= pr.left - 1 &&
        mr.top >= pr.top - 1 &&
        mr.right <= pr.right + 1 &&
        mr.bottom <= pr.bottom + 1,
      popBackground: popStyle.backgroundColor,
      opaqueBackground:
        popStyle.backgroundColor !== '' &&
        popStyle.backgroundColor !== 'transparent',
      popOverflow: popStyle.overflow,
      overflowY: menuStyle.overflowY,
      scrollable: menu.scrollHeight > menu.clientHeight + 1,
      itemCount: items.length,
      allItemsHaveSvg: items.every((item) => item.querySelector('svg')),
      iconsSized,
      labelsInside,
      itemNames: items.map(
        (item) => item.getAttribute('aria-label') || item.textContent?.trim()
      ),
      groups,
      separators: menu.querySelectorAll('[role="separator"]').length,
      popAnimation: popStyle.animationName,
    };
  });
}

export async function scrollMenuToBottom(page) {
  return page.evaluate(async () => {
    const menu = document.querySelector('[role="menu"]');
    menu.scrollTop = menu.scrollHeight;
    await new Promise((resolve) => setTimeout(resolve, 80));
    const last = [...menu.querySelectorAll('[role="menuitem"]')].at(-1);
    const mr = menu.getBoundingClientRect();
    const lr = last.getBoundingClientRect();
    return {
      lastText: last.getAttribute('aria-label') || last.textContent?.trim(),
      lastVisible: lr.top >= mr.top - 1 && lr.bottom <= mr.bottom + 1,
      atBottom: menu.scrollTop + menu.clientHeight >= menu.scrollHeight - 1,
    };
  });
}

export async function assertMenuLayout(page, label, options = {}) {
  const { expectScroll = true, expectedGroups = ['Move', 'Insert below'] } =
    options;
  const metrics = await menuMetrics(page);
  assert(metrics, label + ': menu exists');
  assert(
    metrics.withinViewport,
    label + ': menu within viewport ' + JSON.stringify(metrics)
  );
  assert(
    metrics.popCoversMenu,
    label + ': popover covers menu ' + JSON.stringify(metrics)
  );
  assert(metrics.opaqueBackground, label + ': popover background is opaque');
  assert(
    metrics.popOverflow === 'hidden',
    label + ': popover clips scrolling content'
  );
  assert(metrics.overflowY === 'auto', label + ': menu scrolls internally');
  assert(metrics.itemCount === 19, label + ': 19 actions');
  assert(metrics.allItemsHaveSvg, label + ': every action has an icon');
  assert(metrics.iconsSized, label + ': icons use 14-16px box');
  assert(metrics.labelsInside, label + ': labels stay inside popover');
  assert(
    metrics.separators === 1,
    label + ': move and insert groups separated'
  );
  assert(
    JSON.stringify(metrics.groups) === JSON.stringify(expectedGroups),
    label + ': group headings ' + JSON.stringify(metrics.groups)
  );
  if (expectScroll) {
    assert(metrics.scrollable, label + ': menu has internal overflow');
    const bottom = await scrollMenuToBottom(page);
    assert(
      bottom.atBottom && bottom.lastVisible,
      label + ': scroll reaches last action'
    );
  }
  return metrics;
}
