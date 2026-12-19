import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { EditorMessagesProvider } from '../src/editor-messages.tsx';
import { SuggestionMenus } from '../src/index.ts';
import { slashItems } from '../src/slash-menu-items.ts';
import { SlashMenuPanel, TriggerMenuPanel } from '../src/slash-menu-panel.tsx';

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

test('a disabled standalone menu never subscribes or requires a composer', () => {
  expect(
    renderToStaticMarkup(
      <SuggestionMenus disabled menus={[{ trigger: '#', items: () => [] }]} />
    )
  ).toBe('');
});

test('host trigger panel retains ListBox semantics around custom item content', () => {
  const html = renderToStaticMarkup(
    <TriggerMenuPanel
      panel={{ current: null }}
      id="custom-menu"
      ariaLabel="Topics"
      items={[{ id: 'one', label: 'One', description: 'Detail' }]}
      activeIndex={0}
      position={{ top: 10, maxHeight: 120 }}
      onHover={() => {}}
      onSelect={() => {}}
      renderItem={(item, active) => (
        <span>
          {active ? 'Current: ' : ''}
          {item.label}
        </span>
      )}
    />
  );
  expect(html).toContain('id="custom-menu"');
  expect(html).toContain('role="listbox"');
  expect(html).toContain('aria-label="Topics"');
  expect(html).toContain('aria-selected="true"');
  expect(html).toContain('Current: One');
  expect(html).toContain('data-editor-suggestion-menu=""');
  expect(html).not.toContain('data-editor-slash-menu');
});

test('host trigger empty state uses the existing writing message override', () => {
  const html = renderToStaticMarkup(
    <EditorMessagesProvider messages={{ writing: { noResults: '没有匹配项' } }}>
      <TriggerMenuPanel
        panel={{ current: null }}
        id="empty-menu"
        ariaLabel="Topics"
        items={[]}
        activeIndex={0}
        position={{ top: 10 }}
        onHover={() => {}}
        onSelect={() => {}}
      />
    </EditorMessagesProvider>
  );
  expect(html).toContain('没有匹配项');
  expect(html).not.toContain('aria-selected="true"');
  expect(html).toContain('data-empty="true"');
});
