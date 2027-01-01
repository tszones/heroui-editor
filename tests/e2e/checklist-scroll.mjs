import assert from 'node:assert/strict';
import { checkColumns } from './checklist-columns.mjs';

// Observe the native events through dispatch. At capture time Lexical hasn't
// had a chance to cancel touchstart yet. Never dispatch a pointercancel here.
function observeSwipe(root, part) {
  const frame = root.closest('[data-editor-scroll]');
  const rows = [...root.querySelectorAll('li[data-editor-checklist-item]')];
  const boxes = rows.map((li) => li.querySelector(':scope > [role=checkbox]'));
  const row = rows[3];
  const markers = root.closest('[data-style=check-board]')
    .querySelectorAll('[data-editor-checklist-visual]');
  const marker = markers[3];
  const label = row.querySelector('[data-lexical-text]');
  const mark = marker.getBoundingClientRect();
  const x = {
    marker: mark.left + mark.width / 2,
    focused: mark.left + mark.width / 2,
    multi: mark.left + mark.width / 2,
    fast: mark.left + mark.width / 2,
    text: label.getBoundingClientRect().left + 30,
    blank: row.getBoundingClientRect().right - 16,
  }[part];
  const y = mark.top + mark.height / 2;
  const target = part === 'text' ? label : row;
  if (document.elementFromPoint(x, y) !== target) throw Error(`Missed ${part}`);
  const extra = markers[1].getBoundingClientRect();
  const second = { x: extra.left + extra.width / 2, y: extra.top + extra.height / 2 };
  if (part === 'multi' && document.elementFromPoint(second.x, second.y) !== rows[1])
    throw Error('Second finger missed row 2');
  const position = () => ({
    page: scrollY,
    pageMax: document.scrollingElement.scrollHeight - innerHeight,
    frame: frame.scrollTop,
    frameMax: frame.scrollHeight - frame.clientHeight,
  });
  const editor = root.__lexicalEditor;
  if (editor?.getRootElement() !== root) throw Error('Missing editor for selection check');
  const rowOf = (node) => rows.findIndex(li => node instanceof Node && li.contains(node)) + 1;
  function endpoints() {
    const dom = getSelection();
    const selection = editor.getEditorState()._selection;
    const point = (p, node) => {
      if (!p) return null;
      const element = editor.getElementByKey(p.key);
      return {
        key: p.key, offset: p.offset, type: p.type, row: rowOf(element),
        sameText: node?.nodeType === Node.TEXT_NODE && element === node.parentElement,
      };
    };
    return {
      dom: [rowOf(dom.anchorNode), rowOf(dom.focusNode)], collapsed: dom.isCollapsed,
      lexical: [point(selection?.anchor, dom.anchorNode), point(selection?.focus, dom.focusNode)],
      lexicalCollapsed: selection?.isCollapsed() ?? null,
    };
  }
  const focused = document.activeElement;
  const { anchorNode, focusNode } = getSelection();
  const state = () => ({
    text: rows.map((li) => li.textContent),
    checked: boxes.map((box) => box.getAttribute('aria-checked')),
    order: [...root.querySelectorAll('li[data-editor-checklist-item]')].map(
      (li) => rows.indexOf(li)
    ),
    focus: document.activeElement.tagName,
    editing: document.activeElement === root,
    box: boxes.indexOf(document.activeElement) + 1,
    selection: endpoints(),
    ranges: getSelection().rangeCount,
    offsets: [getSelection().anchorOffset, getSelection().focusOffset],
    sameSelection: document.activeElement === focused &&
      getSelection().anchorNode === anchorNode && getSelection().focusNode === focusNode,
    counts: [...root.querySelectorAll('[data-column]')].map(el => Number(el.lastElementChild.textContent)),
  });
  const start = {
    point: { x, y }, second, before: position(), initial: state(),
    touchAction: [target, frame].map((el) => getComputedStyle(el).touchAction),
  };
  const bits = () => boxes.map(b => Number(b.ariaChecked === 'true')).join('');
  const events = [];
  const captured = new Map();
  const abort = new AbortController();
  for (const type of [
    'pointerdown', 'touchstart', 'pointermove', 'touchmove', 'pointercancel', 'pointerup', 'touchend',
    'touchcancel', 'click', 'focusin', 'beforeinput', 'input', 'scroll', 'scrollend',
  ]) {
    window.addEventListener(type, (event) => {
      events.push(event);
      if (part !== 'fast') return;
      const point = event.changedTouches?.[0] ?? event;
      const hit = Number.isFinite(point.clientX)
        ? document.elementFromPoint(point.clientX, point.clientY) : null;
      captured.set(event, {
        bits: bits(), atPoint: rowOf(hit), targetRow: rowOf(event.target),
        targetTag: event.target.tagName, activeBox: boxes.indexOf(document.activeElement) + 1,
        fromTouch: event.pointerType === 'touch' || !!event.sourceCapabilities?.firesTouchEvents,
      });
    }, {
      capture: true, passive: true, signal: abort.signal,
    });
  }
  // A window capture alone also saw the broken start. Follow each native
  // object past our listeners, through the target, and up to the host.
  const route = new Map();
  const watch = (element, name, capture = false) => {
    for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
      element.addEventListener(type, event => {
        if (!route.has(event)) route.set(event, []);
        route.get(event).push(name);
      }, { capture, passive: true, signal: abort.signal });
    }
  };
  watch(root, 'late', true);
  if (part === 'fast') rows.forEach(li => watch(li, 'target'));
  else watch(target, 'target');
  if (part === 'multi') watch(rows[1], 'target');
  watch(root, 'root');
  watch(root.closest('article'), 'host');
  // A toggle and an immediate undo must fail even if the final bits match.
  const changes = [];
  const observer = new MutationObserver((records) => changes.push(...records));
  for (const box of boxes) {
    observer.observe(box, { attributeFilter: ['aria-checked'], attributeOldValue: true });
  }
  return {
    start,
    scrolled: (type, owner) => events.some((e) => e.type === type &&
      e.target === (owner === 'page' ? document : frame)),
    markerPoint(index) {
      const rect = rows[index].getBoundingClientRect();
      const x = rect.left + 8;
      const y = rect.top + 21;
      if (document.elementFromPoint(x, y) !== rows[index]) throw Error('Real marker missed');
      return { x, y };
    },
    read() {
      changes.push(...observer.takeRecords());
      // Walk backwards so A → B → A in one observer batch still counts twice.
      const values = boxes.map(box => box.ariaChecked);
      const flips = [];
      for (let i = changes.length - 1; i >= 0; --i) {
        const { target, oldValue } = changes[i];
        const index = boxes.indexOf(target);
        if (oldValue !== values[index]) flips.unshift([index + 1, oldValue, values[index]]);
        values[index] = oldValue;
      }
      return {
        flips, bits: bits(),
        marks: [...root.closest('article').querySelectorAll('[data-editor-checklist-visual]')].map(el => ({
          ...el.getBoundingClientRect().toJSON(), value: el.dataset.editorChecklistVisual,
        })),
        after: position(), final: state(),
        heads: [...root.querySelectorAll('[data-column]')].map(el => ({
          ...el.getBoundingClientRect().toJSON(), name: el.dataset.column, title: el.firstChild.textContent,
          count: Number(el.lastElementChild.textContent),
        })),
        rows: rows.map((li, i) => ({
          ...li.getBoundingClientRect().toJSON(), text: li.textContent,
          checked: boxes[i].getAttribute('aria-checked'),
          overflow: li.scrollWidth > li.clientWidth + 1,
        })),
        intact: boxes.every((box, i) =>
          rows[i].isConnected && root.contains(rows[i]) &&
          rows[i].querySelectorAll(':scope > [role=checkbox]').length === 1 &&
          rows[i].querySelector(':scope > [role=checkbox]') === box &&
          rows[i].dataset.editorListitemChecked === box.getAttribute('aria-checked')
        ),
        changed: changes.some((r) => r.oldValue !== r.target.getAttribute('aria-checked')),
        events: events.map((e) => ({
          ...captured.get(e), type: e.type, time: e.timeStamp, trusted: e.isTrusted,
          active: e.touches && Array.from(e.touches, t => t.identifier),
          cancelable: e.cancelable, prevented: e.defaultPrevented,
          pointer: e.pointerId, kind: e.pointerType, hit: e.target === target,
          route: route.get(e), row: rows.indexOf(e.target) + 1,
          touch: e.changedTouches?.[0]?.identifier,
          ids: e.changedTouches && Array.from(e.changedTouches, t => t.identifier),
          x: (e.changedTouches?.[0] ?? e).clientX,
          y: (e.changedTouches?.[0] ?? e).clientY,
          owner: e.target === document ? 'page' : e.target === frame ? 'frame' : null,
        })),
      };
    },
    close() {
      observer.disconnect();
      abort.abort();
    },
  };
}

async function swipe(page, session, { x, y }) {
  const send = (type, dy) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: dy == null ? [] : [{ x, y: y - dy, id: 1 }],
  });
  await send('touchStart', 0);
  for (const dy of [6, 18, 36, 60, 90, 120]) {
    await send('touchMove', dy);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  }
  await send('touchEnd');
}

const paint = (page) => page.evaluate(() => new Promise((resolve) =>
  requestAnimationFrame(() => requestAnimationFrame(resolve))
));

function assertSwipe({ part, owner, before, initial, point }, result) {
  const { after, final, intact, changed, events } = result;
  const why = JSON.stringify({ part, owner, point, before, ...result });
  const one = (type) => {
    const matches = events.filter((e) => e.type === type);
    assert.equal(matches.length, 1, why);
    assert(matches[0].trusted, why);
    return matches[0];
  };
  assert.deepEqual(final, initial, why);
  assert(intact && !changed && !result.flips.length, why);
  checkColumns(result, true);
  const contacts = events.filter(e => e.type.startsWith('touch'));
  for (const e of contacts) {
    assert(e.trusted && !e.prevented, why);
    assert.deepEqual(e.route, ['late', 'target', 'root', 'host'], why);
  }
  if (part === 'multi') {
    const ids = (type) => contacts.filter(e => type.includes(e.type)).flatMap(e => e.ids).sort();
    const starts = ids(['touchstart']);
    assert.equal(starts.length, 2, why);
    assert.equal(new Set(starts).size, 2, why);
    assert(contacts.some(e => e.type === 'touchstart' &&
      e.active.length === 2 && starts.every(id => e.active.includes(id))), why);
    assert.deepEqual(starts, ids(['touchend', 'touchcancel']), why);
    const downs = events.filter(e => e.type === 'pointerdown');
    assert.deepEqual(downs.map(e => e.row).sort(), [2, 4], why);
    assert.equal(new Set(downs.map(e => e.pointer)).size, 2, why);
    for (const down of downs) {
      assert(down.trusted && down.kind === 'touch', why);
      assert.equal(events.filter(e => e.trusted && e.pointer === down.pointer &&
        ['pointerup', 'pointercancel'].includes(e.type)).length, 1, why);
    }
    assert.deepEqual(after, before, why);
    assert(!events.some(e => ['click', 'focusin', 'input', 'beforeinput'].includes(e.type)), why);
    return [];
  }
  const forbidden = ['click', 'focusin', 'beforeinput', 'input', 'pointerup', 'touchcancel'];
  assert(!events.some((e) => forbidden.includes(e.type)), why);

  const down = one('pointerdown');
  const start = one('touchstart');
  const cancel = one('pointercancel');
  const end = one('touchend');
  assert(down.hit && down.kind === 'touch' && start.hit && !start.prevented, why);
  assert.equal(down.prevented, part === 'marker' || part === 'focused', why);
  assert(contacts.some(e => e.type === 'touchmove'), why);
  assert(contacts.every(e => e.hit && e.touch === start.touch), why);
  assert(Math.abs(down.x - point.x) < 1 && Math.abs(down.y - point.y) < 1, why);
  assert(cancel.pointer === down.pointer && end.touch === start.touch, why);
  assert(!end.prevented && Math.abs(start.y - end.y - 120) < 1, why);
  assert(events.indexOf(down) < events.indexOf(cancel), why);
  assert(events.indexOf(start) < events.indexOf(end), why);

  const owners = ['frame', 'page'].filter((key) => after[key] > before[key]);
  assert.deepEqual(owners, [owner], why);
  const other = owner === 'page' ? 'frame' : 'page';
  assert.equal(after[other], before[other], why);
  assert(!events.some(e => e.type === 'scroll' && e.owner === other), why);
  for (const key of owners) {
    assert(before[key + 'Max'] > before[key], why);
    assert(events.some((e) => e.type === 'scroll' && e.trusted && e.owner === key), why);
  }
  return owners;
}

async function openBoard(page, baseUrl, scenario) {
  const fast = scenario === 'fast';
  const path = fast ? '/components?scheme=light#checklists'
    : '/zh-CN/components?ui=shadcn&scheme=dark#checklists';
  await page.goto(baseUrl + path, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('#root[data-ready] #checklists').waitFor();
  const card = page.locator('[data-group=checklists] article[data-style=check-board]');
  const root = card.locator('[data-lexical-editor][contenteditable=true]');
  await card.scrollIntoViewIfNeeded();
  await card.locator('[data-editor-checklist-visual]').nth(4).waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await root.evaluate((el, scenario) => {
    const frame = el.closest('[data-editor-scroll]');
    if (scenario === 'frame') {
      // Constrain only this disposable fixture. Keep row 4 fully in view
      // and the remaining rows below it so the inner pane has room to pan.
      const fourth = el.querySelectorAll('li[data-editor-checklist-item]')[3];
      const height = fourth.getBoundingClientRect().bottom - frame.getBoundingClientRect().top;
      frame.style.maxHeight = Math.ceil(height + 4) + 'px';
    }
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    frame.scrollTop = 0;
  }, scenario);
  await paint(page);
  assert.deepEqual(await page.evaluate(() => {
    const { lang, dataset } = document.documentElement;
    return [innerWidth, innerHeight, lang, dataset.library, dataset.themeResolved];
  }), fast ? [390, 844, 'en', 'hero', 'light'] : [390, 844, 'zh-CN', 'shadcn', 'dark']);
  return root;
}

async function verifyOwner(page, baseUrl, owner) {
  const root = await openBoard(page, baseUrl, owner);
  const session = await page.context().newCDPSession(page);
  const results = [];
  try {
    for (const part of ['marker', 'text', 'blank', 'multi', 'focused']) {
      // Reset only between gestures. Do not move either owner during a trial.
      if (results.length) {
        await root.evaluate((el, pos) => {
          el.closest('[data-editor-scroll]').scrollTop = pos.frame;
          window.scrollTo({ top: pos.page, behavior: 'instant' });
        }, results[0].before);
      }
      await paint(page);
      if (part === 'focused') {
        // Real text tap. Do not manufacture focus or install a selection.
        const label = root.locator('li[data-editor-checklist-item] [data-lexical-text]').nth(1);
        await label.tap();
        await paint(page);
      }
      const probe = await root.evaluateHandle(observeSwipe, part);
      try {
        const start = { part, owner, ...await probe.evaluate((p) => p.start) };
        const { point, before, initial } = start;
        assert.deepEqual(initial.text, ['订会议室', '发邀请', '订午餐', '打印胸牌', '试投影仪']);
        assert.deepEqual(initial.checked, ['true', 'false', 'true', 'false', 'false']);
        assert.deepEqual(initial.counts, [3, 2]);
        if (part === 'focused') {
          const { dom, collapsed, lexical, lexicalCollapsed } = initial.selection;
          assert(initial.editing && initial.ranges === 1 && initial.offsets[0] === initial.offsets[1]);
          assert(collapsed && lexicalCollapsed);
          assert.deepEqual(dom, [2, 2]);
          assert.deepEqual(lexical[0], lexical[1]);
          assert(lexical.every((p, i) => p && p.row === 2 && p.type === 'text' &&
            p.sameText && p.key && p.offset === initial.offsets[i]));
        } else {
          assert.equal(initial.focus, 'BODY');
          assert.equal(initial.ranges, 0);
        }
        assert(before[owner + 'Max'] > before[owner], 'no room for ' + owner);
        if (owner === 'page') assert.equal(before.frameMax, 0);
        if (results.length) {
          assert.deepEqual(before, results[0].before);
          assert.equal(point.y, results[0].point.y);
        }
        if (part === 'multi') {
          const first = { ...point, id: 1 };
          await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] });
          await session.send('Input.dispatchTouchEvent', {
            type: 'touchStart', touchPoints: [first, { ...start.second, id: 2 }],
          });
          await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else await swipe(page, session, point);
        await paint(page);
        if (part !== 'multi' && await probe.evaluate((p, key) => p.scrolled('scroll', key), owner)) {
          await page.waitForFunction(({ p, key }) => p.scrolled('scrollend', key),
            { p: probe, key: owner }, { timeout: 2500 });
        }
        const result = await probe.evaluate((p) => p.read());
        const owners = assertSwipe(start, result);
        results.push({ ...start, ...result, owners });
      } finally {
        await probe.evaluate((p) => p.close());
        await probe.dispose();
      }
    }
    return results;
  } finally {
    await session.detach();
  }
}

export async function verifyChecklistScroll(page, baseUrl) {
  const pageScroll = await verifyOwner(page, baseUrl, 'page');
  // Start the second series without the caret from the last focused swipe.
  await page.goto('about:blank');
  const frameScroll = await verifyOwner(page, baseUrl, 'frame');
  return [...pageScroll, ...frameScroll];
}

// Keep the actual LI and direct checkbox objects through the entire reflow.
// The next hit is measured again, never inferred from the previous row order.
export async function verifyChecklistReorder(page, baseUrl) {
  const root = await openBoard(page, baseUrl, 'fast');
  const probe = await root.evaluateHandle(observeSwipe, 'fast');
  const steps = [];
  const order = [2, 4, 5, 1, 2, 3, 4, 5, 3];
  const expected = ['11100', '11110', '11111', '01111', '00111', '00011', '00001', '00000', '00100'];
  const text = ['Book the room', 'Send the invitations', 'Order lunch', 'Print the badges', 'Test the projector'];
  const released = [];
  const flips = [];
  const read = () => probe.evaluate(p => p.read());
  function check(step, bits) {
    const { final, rows, marks, heads } = step;
    assert.equal(step.bits, bits);
    assert(step.intact && marks.length === 5);
    assert.deepEqual(final.text, text);
    assert.deepEqual(final.order, [0, 1, 2, 3, 4]);
    assert.deepEqual(heads.map(h => h.name), ['todo', 'done']);
    assert.deepEqual(heads.map(h => h.title), ['To do', 'Done']);
    const done = bits.split('1').length - 1;
    assert.deepEqual(final.counts, [5 - done, done]);
    assert.deepEqual(step.flips, flips);
    checkColumns(step, true);
    for (const [i, row] of rows.entries()) {
      const mark = marks[i];
      assert.equal(mark.value, bits[i] === '1' ? 'checked' : 'unchecked');
      assert(Math.abs(mark.left - row.left) < 3 && mark.top >= row.top && mark.bottom <= row.bottom);
    }
    assert(!step.events.some(e => ['input', 'beforeinput', 'scroll', 'touchcancel', 'pointercancel'].includes(e.type)));
  }
  try {
    let prior = await read();
    const position = prior.after;
    check(prior, '10100');
    for (const [i, number] of order.entries()) {
      const point = await probe.evaluate((p, n) => p.markerPoint(n - 1), number);
      await page.touchscreen.tap(point.x, point.y);
      await paint(page);
      const next = await read();
      const events = next.events.slice(prior.events.length);
      function one(type) {
        const matches = events.filter(e => e.type === type);
        assert.equal(matches.length, 1, JSON.stringify(events));
        const [event] = matches;
        assert(event.trusted && event.row === number && event.bits === prior.bits);
        assert(Math.abs(event.x - point.x) < 1 && Math.abs(event.y - point.y) < 1);
        return event;
      }
      const down = one('pointerdown');
      const start = one('touchstart');
      const up = one('pointerup');
      const end = one('touchend');
      assert.equal(down.atPoint, number);
      assert(down.kind === 'touch' && down.prevented && up.kind === 'touch');
      assert(up.pointer === down.pointer && start.touch != null && start.touch === end.touch);
      assert(!up.prevented && (!end.cancelable || events.indexOf(end) < events.indexOf(up) || end.prevented));
      assert(!start.prevented && events.indexOf(down) < events.indexOf(up));
      assert(events.indexOf(start) < events.indexOf(end));
      for (const e of [start, end]) assert.deepEqual(e.route, ['late', 'target', 'root', 'host']);
      const last = events.indexOf(end) > events.indexOf(up) ? end : up;
      released.push({ number, pointer: up.pointer, up: up.time, last: last.time, hit: last.atPoint });
      flips.push([number, String(prior.bits[number - 1] === '1'), String(expected[i][number - 1] === '1')]);
      check(next, expected[i]);
      assert.equal(next.final.box, number);
      assert.deepEqual(next.after, position);
      steps.push({ point, number, bits: next.bits, heads: next.heads, rows: next.rows, events });
      prior = next;
    }
    assert.equal(new Set(released.map(e => e.pointer)).size, order.length);
    assert.deepEqual([steps[2], steps[7]].map(s => s.heads.map(h => h.count)), [[0, 5], [5, 0]]);
    assert(Math.abs(steps[5].point.y - steps[8].point.y) > 10);
    for (const key of ['up', 'last']) {
      const gap = released[8][key] - released[5][key];
      assert(gap > 0 && gap < 500, 'fast third-row return missing ' + JSON.stringify(released));
    }
    for (const [key, bits] of [['Control+z', '00000'], ['Control+Shift+z', '00100']]) {
      await page.keyboard.press(key);
      await paint(page);
      const next = await read();
      flips.push([3, String(prior.bits[2] === '1'), String(bits[2] === '1')]);
      check(next, bits);
      assert.deepEqual(next.after, position);
      steps.push({ key, bits, focus: next.final, events: next.events.slice(prior.events.length) });
      prior = next;
    }
    const clicks = prior.events.filter(e => e.type === 'click');
    const observed = clicks.filter(e => e.trusted && e.fromTouch && e.targetTag === 'LI' && e.row > 0);
    for (const click of observed) {
      const tap = released.find(e => e.pointer === click.pointer && e.last <= click.time);
      if (tap) assert.equal(click.row, tap.number, 'compatibility click hit a different row');
    }
    const compatibility = { observed, clicks, status: observed.length ? 'observed' : 'unobserved' };
    if (!observed.length) console.warn('Checklist compatibility click unobserved. Coverage remains open.');
    return { steps, released, flips, compatibility };
  } finally {
    await probe.evaluate(p => p.close());
    await probe.dispose();
  }
}
