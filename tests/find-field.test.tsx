import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { FindField } from '../src/find-field.tsx';

test('find field uses HeroUI TextField and Input', () => {
  const html = renderToStaticMarkup(
    <FindField
      find={{
        text: 'needle',
        matchCase: false,
        index: 0,
        count: 0,
        mark: () => () => {},
        search: () => {},
        toggle: () => {},
        move: () => {},
        replace: () => {},
      }}
      input={{ current: null }}
    />
  );
  expect(html).toContain('data-slot="textfield"');
  expect(html).toContain('data-slot="input"');
  expect(html).toContain('aria-label="Find"');
  expect(html).toContain('placeholder="Find"');
});
