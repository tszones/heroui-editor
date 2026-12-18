import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { slashItems } from '../src/slash-menu-items.ts';
import { SlashMenuPanel } from '../src/slash-menu-panel.tsx';

test('slash menu renders HeroUI ListBox options with active selection', () => {
  const html = renderToStaticMarkup(
    <SlashMenuPanel
      panel={{ current: null }}
      items={slashItems.slice(0, 3)}
      activeIndex={1}
      position={{ top: 120, left: 40 }}
      onHover={() => {}}
      onSelect={() => {}}
    />
  );
  expect(html).toContain('data-slot="list-box"');
  expect(html).toContain('role="listbox"');
  expect(html).toContain('aria-label="Insert block"');
  expect(html).toContain('data-editor-slash-menu=""');
  expect(html).toContain('data-editor-scroll="true"');
  expect(html).toContain('style="top:120px;left:40px"');
  expect(html.match(/data-slot="list-box-item"/g)?.length ?? 0).toBe(3);
  expect(html.match(/role="option"/g)?.length ?? 0).toBe(3);
  expect(html.match(/aria-selected="true"/g)?.length ?? 0).toBe(1);
  expect(html.match(/aria-selected="false"/g)?.length ?? 0).toBe(2);
  expect(html).not.toMatch(/<button(?![^>]*data-slot="button")/);
});
