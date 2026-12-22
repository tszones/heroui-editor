import { verifyDefaultLight } from './default-light.ts';
import {
  verifyDefaultDark,
  verifyDefaultDocs,
  verifyLegacyStorage,
} from './default-rest.ts';
import type { Browser, Context } from './helpers.ts';

export async function verifyDefault(
  browser: Browser,
  ctx: Context,
  fixture: string
) {
  await verifyDefaultLight(browser, ctx, fixture);
  await verifyDefaultDocs(browser, ctx, fixture);
  await verifyDefaultDark(browser, ctx, fixture);
  await verifyLegacyStorage(browser, ctx);
}
