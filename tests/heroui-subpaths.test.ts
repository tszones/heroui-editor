import { expect, test } from 'bun:test';
import { useHeroUiSubpaths } from '../scripts/heroui-subpaths.ts';
import { compiledSource } from './support/compiled-source.ts';

test('compiled imports name one HeroUI component each', () => {
  expect(
    useHeroUiSubpaths(
      "import { ListBox, useLocale, Button as B } from '@heroui/react';"
    )
  ).toBe(
    [
      "import { ListBox } from '@heroui/react/list-box';",
      "import { useLocale } from '@heroui/react/rac';",
      "import { Button as B } from '@heroui/react/button';",
    ].join('\n')
  );
});

test('nothing we use brings the whole HeroUI index along', () => {
  const whole = compiledSource().filter(([, code]) =>
    /from ['"]@heroui\/react['"]/.test(useHeroUiSubpaths(code))
  );
  expect(whole.map(([file]) => file)).toEqual([]);
});
