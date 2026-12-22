import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { SuggestionMenus } from '../src/index.ts';

test('a disabled standalone menu never subscribes or requires a composer', () => {
  expect(
    renderToStaticMarkup(
      <SuggestionMenus disabled menus={[{ trigger: '#', items: () => [] }]} />
    )
  ).toBe('');
});
