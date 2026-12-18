import { assert } from './support.mjs';

function sidebarGeometry(page, scope) {
  return page.evaluate((scope) => {
    const boxRect = (box) => ({
      x: box.x,
      y: box.y,
      right: box.right,
      bottom: box.bottom,
      width: box.width,
      height: box.height,
    });
    const rect = (element) =>
      element ? boxRect(element.getBoundingClientRect()) : null;
    const centerY = (box) => (box ? box.y + box.height / 2 : null);
    const textRect = (element) => {
      const node = [...element.childNodes].find(
        (child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim()
      );
      if (!node) return null;
      const range = document.createRange();
      range.selectNodeContents(node);
      return boxRect(range.getBoundingClientRect());
    };
    const triggerNode = document.querySelector(
      `${scope} [data-slot="select-trigger"]`
    );
    const triggerValue = triggerNode.querySelector(
      '[data-slot="select-value"]'
    );
    const triggerIcon = triggerValue?.querySelector('svg');
    const triggerLabel =
      triggerValue?.querySelector('[data-slot="label"]') ?? null;
    const triggerIndicator = triggerNode.querySelector(
      '[data-slot="select-default-indicator"], [data-slot="select-indicator"]'
    );
    const browseRows = [
      ...document.querySelectorAll(
        `${scope} .docs-sidebar-header .docs-nav-row`
      ),
    ].map((row) => ({
      row: rect(row),
      textContent: textRect(row),
    }));
    const docsRows = [
      ...document.querySelectorAll(`${scope} .docs-sidebar-nav .docs-nav-row`),
    ]
      .filter((row) => row.querySelector(':scope > svg'))
      .map((row) => ({
        row: rect(row),
        icon: rect(row.querySelector(':scope > svg')),
        textContent: textRect(row),
      }));
    const trigger = rect(triggerNode);
    return {
      trigger,
      triggerClass: triggerNode.className,
      triggerValue: rect(triggerValue),
      triggerIcon: rect(triggerIcon),
      triggerLabel: rect(triggerLabel),
      triggerIndicator: rect(triggerIndicator),
      triggerCenters: {
        row: centerY(trigger),
        icon: centerY(rect(triggerIcon)),
        label: centerY(rect(triggerLabel)),
        indicator: centerY(rect(triggerIndicator)),
      },
      browseRows,
      docsRows,
      overflow: document.documentElement.scrollWidth - innerWidth,
      viewport: innerWidth,
      legacyMenuCount: document.querySelectorAll('.docs-section-menu').length,
    };
  }, scope);
}

function menuGeometry(page) {
  return page.evaluate(() => {
    const rect = (element) => {
      if (!element) return null;
      const box = element.getBoundingClientRect();
      return {
        x: box.x,
        y: box.y,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
      };
    };
    const centerY = (box) => (box ? box.y + box.height / 2 : null);
    const menuNode = document.querySelector('[data-slot="select-popover"]');
    const options = [...menuNode.querySelectorAll('[role="option"]')];
    const optionDetails = options.map((option) => ({
      row: rect(option),
      icon: rect(option.querySelector(':scope > svg')),
      label: rect(option.querySelector('[data-slot="label"]')),
      indicator: rect(
        option.querySelector('[data-slot="list-box-item-indicator"]')
      ),
    }));
    return {
      menu: rect(menuNode),
      menuClass: menuNode.className,
      optionRects: options.map(rect),
      optionClasses: options.map((option) => option.className),
      optionDetails: optionDetails.map((option) => ({
        ...option,
        centers: {
          row: centerY(option.row),
          icon: centerY(option.icon),
          label: centerY(option.label),
          indicator: centerY(option.indicator),
        },
      })),
    };
  });
}

export async function collectGeometry(page, scope) {
  const sidebar = await sidebarGeometry(page, scope);
  const menu = await menuGeometry(page);
  return { ...sidebar, ...menu };
}

function near(a, b, tolerance = 1) {
  return a !== null && b !== null && Math.abs(a - b) <= tolerance;
}

function assertBaseGeometry(geometry, label) {
  assert(
    geometry.triggerClass.includes('select__trigger'),
    `${label}: trigger uses HeroUI Select styles`
  );
  assert(
    geometry.menuClass.includes('select__popover') &&
      geometry.legacyMenuCount === 0,
    `${label}: popover uses native HeroUI Select styles`
  );
  assert(
    geometry.trigger.width >= 150 &&
      geometry.trigger.x >= 0 &&
      geometry.trigger.right <= geometry.viewport + 1,
    `${label}: trigger fits the sidebar/drawer`
  );
  assert(
    geometry.menu.x >= 0 &&
      geometry.menu.right <= geometry.viewport + 1 &&
      geometry.menu.bottom <= 900,
    `${label}: menu stays inside the viewport`
  );
  assert(
    geometry.optionRects.length === 2 &&
      geometry.optionRects.every(
        (box) =>
          box.x >= geometry.menu.x - 1 &&
          box.right <= geometry.menu.right + 1 &&
          box.y >= geometry.menu.y - 1 &&
          box.bottom <= geometry.menu.bottom + 1
      ) &&
      geometry.optionClasses.every((className) =>
        className.includes('list-box-item')
      ),
    `${label}: options use native HeroUI ListBox item styles`
  );
  assert(geometry.overflow <= 1, `${label}: no horizontal overflow`);
}

function assertClosedAlignment(geometry, label) {
  const trigger = geometry.trigger;
  const icon = geometry.triggerIcon;
  const triggerLabel = geometry.triggerLabel;
  const indicator = geometry.triggerIndicator;
  const browseRow = geometry.browseRows[0];
  const docsRow = geometry.docsRows[0];
  assert(
    icon && triggerLabel && indicator && browseRow && docsRow,
    `${label}: trigger and sidebar alignment anchors exist`
  );
  assert(
    near(trigger.x, browseRow.row.x) && near(trigger.x, docsRow.row.x),
    `${label}: trigger left edge aligns with sidebar rows`
  );
  assert(
    near(icon.x, docsRow.icon.x) && near(icon.x, browseRow.textContent.x),
    `${label}: trigger icon aligns with sidebar icon/content column`
  );
  assert(
    near(triggerLabel.x, docsRow.textContent.x),
    `${label}: trigger label aligns with docs link text column`
  );
  assert(
    near(geometry.triggerCenters.icon, geometry.triggerCenters.row, 0.75) &&
      near(geometry.triggerCenters.label, geometry.triggerCenters.row, 0.75) &&
      near(
        geometry.triggerCenters.indicator,
        geometry.triggerCenters.row,
        0.75
      ),
    `${label}: trigger icon, label and indicator share the vertical centerline`
  );
  assert(
    near(icon.x - trigger.x, trigger.right - indicator.right, 1.5),
    `${label}: trigger has even inline spacing around its content`
  );
  assert(
    near(
      triggerLabel.x - icon.right,
      docsRow.textContent.x - docsRow.icon.right,
      1
    ),
    `${label}: trigger icon-to-label gap matches sidebar rows`
  );
}

function assertOpenAlignment(geometry, label) {
  const [firstOption, secondOption] = geometry.optionDetails;
  assert(
    firstOption &&
      secondOption &&
      near(firstOption.icon.x, secondOption.icon.x) &&
      near(firstOption.label.x, secondOption.label.x) &&
      near(firstOption.indicator.right, secondOption.indicator.right),
    `${label}: option icon, label and indicator columns align`
  );
  for (const option of geometry.optionDetails) {
    assert(
      near(option.centers.icon, option.centers.row, 0.75) &&
        near(option.centers.label, option.centers.row, 0.75) &&
        near(option.centers.indicator, option.centers.row, 0.75),
      `${label}: option icon, label and indicator share a centerline`
    );
  }
}

export function assertGeometry(geometry, label) {
  assertBaseGeometry(geometry, label);
  assertClosedAlignment(geometry, label);
  assertOpenAlignment(geometry, label);
}
