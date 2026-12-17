import { verifyGlassLight } from './glass-light.ts';
import { verifyGlassDark, verifyGlassDocs } from './glass-rest.ts';
import type { Browser, Context } from './helpers.ts';

export async function verifyGlass(
  browser: Browser,
  ctx: Context,
  fixture: string
) {
  await verifyGlassLight(browser, ctx, fixture);
  await verifyGlassDocs(browser, ctx, fixture);
  await verifyGlassDark(browser, ctx, fixture);
}
