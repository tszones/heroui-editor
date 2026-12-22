import type { Browser } from 'playwright';
import { check } from '../verify-design-system/helpers.ts';
import {
  fillLightTokens,
  verifyInitialPage,
  verifyLightTokenValues,
  verifyPersistence,
  verifyThemedPageStyles,
} from './desktop-edit.ts';
import {
  verifyDarkMode,
  verifyModeSeparation,
  verifySystemMode,
} from './desktop-modes.ts';
import {
  verifyDocsNavigation,
  verifyExamplesNavigation,
  verifyPlaygroundEditor,
  verifyPlaygroundSurface,
} from './desktop-navigation.ts';
import { verifyReset, verifyShareLink } from './desktop-share-reset.ts';
import { type Ctx, newTrackedContext } from './support.ts';

export async function verifyDesktopSuite(browser: Browser, ctx: Ctx) {
  const { context, page, errors } = await newTrackedContext(
    browser,
    { width: 1296, height: 900 },
    ['clipboard-read', 'clipboard-write']
  );
  try {
    await verifyInitialPage(page, ctx);
    await fillLightTokens(page);
    await verifyLightTokenValues(page, ctx);
    await verifyThemedPageStyles(page, ctx);
    await verifyDarkMode(page, ctx);
    await verifyModeSeparation(page, ctx);
    await verifySystemMode(page, ctx);
    await verifyPersistence(page, ctx);
    await verifyDocsNavigation(page, ctx);
    await verifyPlaygroundSurface(page, ctx);
    await verifyPlaygroundEditor(page, ctx);
    await verifyExamplesNavigation(page, ctx);
    await verifyShareLink(browser, page, ctx);
    await verifyReset(page, ctx);
    check(
      ctx,
      'desktop themes flow has no runtime errors',
      errors.length === 0,
      errors.join('; ')
    );
  } finally {
    await context.close();
  }
}
