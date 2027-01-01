import { assert } from './support.mjs';

export async function checklistDomState(page, editor) {
  return page.evaluate(
    (root) => {
      const editable = root.matches('[contenteditable]')
        ? root
        : root.querySelector('[contenteditable="true"]');
      const scope =
        root.closest('[data-example], .playground-editor') ?? document;
      // Match block-styles.css. A narrow viewport can still have a mouse.
      const touchTarget = window.matchMedia(
        '(pointer: coarse), (pointer: fine) and (hover: none)'
      ).matches;
      return {
        items: [
          ...editable.querySelectorAll('li[data-editor-checklist-item]'),
        ].map((li) => {
          const box = li.querySelector(
            ':scope > [data-editor-listitem-checkbox]'
          );
          const rect = li.getBoundingClientRect();
          const style = getComputedStyle(li);
          const before = getComputedStyle(li, '::before');
          const after = getComputedStyle(li, '::after');
          return {
            text: li.innerText,
            checked: box?.getAttribute('aria-checked') ?? null,
            role: box?.getAttribute('role') ?? null,
            itemRole: li.getAttribute('role'),
            tabIndex: box?.getAttribute('tabindex') ?? null,
            itemTabIndex: li.getAttribute('tabindex'),
            overlayMarked: li.getAttribute('data-editor-checklist-overlay'),
            rect: {
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height,
            },
            touchTarget,
            paddingTop: style.paddingTop,
            paddingBottom: style.paddingBottom,
            before: {
              width: before.width,
              height: before.height,
              borderTopWidth: before.borderTopWidth,
              visibility: before.visibility,
              opacity: before.opacity,
              pointerEvents: before.pointerEvents,
              content: before.content,
            },
            after: { content: after.content, visibility: after.visibility },
            textDecoration: style.textDecorationLine,
          };
        }),
        groups: [...editable.querySelectorAll('ul, ol')].map((list) => ({
          role: list.getAttribute('role'),
          checkboxes: list.querySelectorAll(
            ':scope > li[data-editor-checklist-item]'
          ).length,
        })),
        legacyRoleCheckboxes: editable.querySelectorAll('li[role="checkbox"]')
          .length,
        layers: [
          ...scope.querySelectorAll('[data-editor-checklist-layer]'),
        ].map((layer) => ({
          ariaHidden: layer.getAttribute('aria-hidden'),
          inert: layer.hasAttribute('inert'),
        })),
        accessibleCheckboxes: root.querySelectorAll('[role="checkbox"]').length,
      };
    },
    await editor.elementHandle()
  );
}

export async function checklistVisualState(page, editor) {
  return page.evaluate(
    (root) => {
      const scope =
        root.closest('[data-example], .playground-editor') ?? document;
      return [...scope.querySelectorAll('[data-editor-checklist-visual]')].map(
        (visual) => {
          const rect = visual.getBoundingClientRect();
          const root = visual.querySelector('[data-slot="checkbox"]');
          const controlRect = visual
            .querySelector('[data-slot="checkbox-control"]')
            ?.getBoundingClientRect();
          return {
            state: visual.getAttribute('data-editor-checklist-visual'),
            ariaHidden: visual.getAttribute('aria-hidden'),
            selected: root?.getAttribute('data-selected'),
            disabled: root?.getAttribute('data-disabled'),
            hovered: visual.getAttribute('data-hovered'),
            focused: visual.getAttribute('data-focus-visible'),
            hasCheckbox: Boolean(root),
            hasIndicator: Boolean(
              visual.querySelector('[data-slot="checkbox-indicator"]')
            ),
            hasCheckmark: Boolean(
              visual.querySelector(
                '[data-slot="checkbox-default-indicator--checkmark"]'
              )
            ),
            rect: {
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height,
            },
            controlRect: controlRect
              ? {
                  x: controlRect.x,
                  y: controlRect.y,
                  width: controlRect.width,
                  height: controlRect.height,
                }
              : null,
          };
        }
      );
    },
    await editor.elementHandle()
  );
}

export async function checklistState(page, editor) {
  const dom = await checklistDomState(page, editor);
  const visuals = await checklistVisualState(page, editor);
  return { ...dom, visuals };
}

export function assertChecklistItem(item, visual, index, label) {
  assert(visual.hasCheckbox, `${label}: HeroUI checkbox ${index}`);
  assert(visual.hasIndicator, `${label}: HeroUI indicator ${index}`);
  assert(visual.hasCheckmark, `${label}: HeroUI checkmark ${index}`);
  assert(visual.ariaHidden === 'true', `${label}: visual hidden from a11y`);
  const { before, touchTarget, paddingTop, paddingBottom } = item;
  assert(typeof touchTarget === 'boolean', `${label}: missing input media`);
  const offsetY = touchTarget ? 14 : 6;
  assert(
    Math.abs(visual.rect.x - (item.rect.x + 1)) <= 1.5 &&
      Math.abs(visual.rect.y - (item.rect.y + offsetY)) <= 1.5,
    `${label}: visual ${index} aligned with marker (${JSON.stringify({
      visual: visual.rect,
      item: item.rect,
    })})`
  );
  assert(
    visual.controlRect?.width === 16 && visual.controlRect?.height === 16,
    `${label}: HeroUI control size`
  );
  // At the test page's 16px root size, touch adds 8px above and below the row.
  const markerMatches = touchTarget
    ? paddingTop === '8px' &&
      paddingBottom === '8px' &&
      before.width === '44px' &&
      before.height === '44px' &&
      before.visibility === 'visible' &&
      before.opacity === '0' &&
      before.pointerEvents === 'auto' &&
      before.content === '""'
    : before.width === '18px' && before.visibility === 'hidden';
  assert(
    item.overlayMarked === 'true' &&
      markerMatches &&
      (item.after.content === 'none' || item.after.visibility === 'hidden'),
    `${label}: overlay marks the item and hides the CSS fallback (${JSON.stringify({
      touchTarget,
      paddingTop,
      paddingBottom,
      before,
      after: item.after,
    })})`
  );
  assert(
    item.role === 'checkbox' &&
      item.itemRole === null &&
      item.tabIndex === '-1' &&
      item.itemTabIndex === '-1',
    `${label}: list item exposes an inner checkbox and keeps its focus`
  );
  const isChecked = item.checked === 'true';
  assert(
    isChecked === (visual.selected === 'true') &&
      visual.state === (isChecked ? 'checked' : 'unchecked'),
    `${label}: visual selected state matches Lexical checked state`
  );
  assert(
    isChecked
      ? item.textDecoration.includes('line-through')
      : !item.textDecoration.includes('line-through'),
    `${label}: checked text is struck through`
  );
}

export function assertVisualsAligned(state, label) {
  assert(
    state.items.length === state.visuals.length,
    `${label}: one HeroUI visual per checklist item`
  );
  for (const [index, item] of state.items.entries()) {
    assertChecklistItem(item, state.visuals[index], index, label);
  }
  assert(
    state.layers.length === 1 &&
      state.layers[0].ariaHidden === 'true' &&
      state.layers[0].inert,
    `${label}: overlay layer is inert and hidden`
  );
  assert(
    state.accessibleCheckboxes === state.items.length,
    `${label}: single accessible checkbox per item (${state.accessibleCheckboxes} vs ${state.items.length})`
  );
  assert(
    state.groups.some(
      (group) => group.role === null && group.checkboxes > 0
    ),
    `${label}: checklist remains an accessible list`
  );
  assert(
    state.legacyRoleCheckboxes === 0,
    `${label}: no checkbox role on list items`
  );
}

export function assertFallbackVisible(state, label) {
  assert(state.items.length > 0, `${label}: fallback items exist`);
  assert(state.visuals.length === 0, `${label}: no overlay visuals`);
  assert(state.layers.length === 0, `${label}: no overlay layer`);
  for (const [index, item] of state.items.entries()) {
    assert(item.overlayMarked === null, `${label}: item ${index} unmarked`);
    assert(
      item.before.width === '18px' &&
        item.before.borderTopWidth === '1px' &&
        item.before.visibility === 'visible' &&
        item.after.visibility === 'visible',
      `${label}: fallback marker ${index} is visible and tokenized (${JSON.stringify(
        { before: item.before, after: item.after }
      )})`
    );
    assert(
      item.checked === 'true'
        ? item.after.content !== 'none'
        : item.after.content === 'none',
      `${label}: fallback checkmark matches checked state`
    );
  }
  assert(
    state.accessibleCheckboxes === state.items.length,
    `${label}: one accessible checkbox per fallback item`
  );
  assert(
    state.groups.some(
      (group) => group.role === null && group.checkboxes > 0
    ),
    `${label}: fallback checklist remains an accessible list`
  );
  assert(
    state.legacyRoleCheckboxes === 0,
    `${label}: no checkbox role on fallback list items`
  );
}

export async function openExamplePage(page, baseUrl, id) {
  await page.goto(baseUrl + '/docs/extensions', { waitUntil: 'networkidle' });
  const example = page.locator(`[data-example="${id}"]`);
  await example.waitFor();
  await example.scrollIntoViewIfNeeded();
  const editor = example.locator('[contenteditable="true"]');
  await editor.waitFor();
  await page.waitForTimeout(350);
  return { example, editor };
}
