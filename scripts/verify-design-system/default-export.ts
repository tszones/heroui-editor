import type { Browser, Context } from './helpers.ts';
import {
  check,
  css,
  expectColorToken,
  expectContains,
  expectTokenContains,
  expectTokenLength,
  expectValue,
  shot,
  token,
} from './helpers.ts';

const FRAME = '[data-editor-frame]';

async function verifyDefaultType(
  ctx: Context,
  page: import('playwright').Page
) {
  await expectTokenLength(ctx, page, 'default export radius', '--radius', 4);
  await expectTokenLength(
    ctx,
    page,
    'default export field-radius',
    '--field-radius',
    8
  );
  await expectTokenLength(ctx, page, 'default export spacing', '--spacing', 5);
  await expectValue(
    ctx,
    page,
    'default container spacing',
    '.site-container',
    'padding-left',
    '50px'
  );
  await expectContains(
    ctx,
    page,
    'default body font',
    'body',
    'font-family',
    'Export Body'
  );
  await expectContains(
    ctx,
    page,
    'default heading font',
    'main h1',
    'font-family',
    'Export Heading'
  );
  await expectValue(
    ctx,
    page,
    'default editor radius',
    FRAME,
    'border-radius',
    '6px'
  );
  await expectContains(
    ctx,
    page,
    'default editor heading font',
    `${FRAME} h2`,
    'font-family',
    'Export Heading'
  );
  await expectValue(
    ctx,
    page,
    'default editor heading size',
    `${FRAME} h2`,
    'font-size',
    '27.2px'
  );
}

async function verifyDefaultColors(
  ctx: Context,
  page: import('playwright').Page
) {
  await expectColorToken(
    ctx,
    page,
    'default background token',
    'body',
    'background-color',
    '--background'
  );
  await expectColorToken(
    ctx,
    page,
    'default editor surface',
    FRAME,
    'background-color',
    '--surface'
  );
  await expectColorToken(
    ctx,
    page,
    'default editor separator',
    FRAME,
    'border-top-color',
    '--separator'
  );
  check(
    ctx,
    'default overlay shadow token',
    (await token(page, '--overlay-shadow')).length > 0
  );
}

export async function verifyDefaultExport(
  ctx: Context,
  page: import('playwright').Page
) {
  await verifyDefaultType(ctx, page);
  await verifyDefaultColors(ctx, page);
}
