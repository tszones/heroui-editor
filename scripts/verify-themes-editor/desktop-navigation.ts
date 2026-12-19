import type { Page } from 'playwright';
import { check, close, shot } from '../verify-design-system/helpers.ts';
import {
  base,
  type Ctx,
  computed,
  LIGHT_ACCENT,
  LIGHT_BACKGROUND,
  LIGHT_RADIUS,
  LIGHT_SURFACE_SECONDARY,
  px,
  resolvedColor,
  tokenValue,
} from './support.ts';

export async function verifyDocsNavigation(page: Page, ctx: Ctx) {
  await page.goto(`${base}/docs/introduction`, {
    waitUntil: 'networkidle',
  });
  await page.locator('.docs-prose').first().waitFor();
  check(
    ctx,
    'docs inherit custom accent and radius',
    (await tokenValue(page, '--accent')) === LIGHT_ACCENT &&
      (await tokenValue(page, '--radius')) === LIGHT_RADIUS
  );
  check(
    ctx,
    'docs body background uses custom background',
    (await computed(page, 'body', 'background-color')) ===
      (await resolvedColor(page, '--background'))
  );
  await shot(page, ctx, 'themes-docs-custom', false);
}

export async function verifyPlaygroundSurface(page: Page, ctx: Ctx) {
  await page.goto(`${base}/playground?scheme=light`, {
    waitUntil: 'networkidle',
  });
  await page.locator('.playground-editor').waitFor();
  check(
    ctx,
    'playground inherits custom tokens',
    (await tokenValue(page, '--accent')) === LIGHT_ACCENT &&
      (await tokenValue(page, '--surface-secondary')) ===
        LIGHT_SURFACE_SECONDARY
  );
  check(
    ctx,
    'playground panel background resolves from surface token',
    (await computed(page, '.playground-panel', 'background-color')) ===
      (await resolvedColor(page, '--surface'))
  );
  const panelRadius = px(
    await computed(page, '.playground-panel', 'border-radius')
  );
  check(
    ctx,
    'playground panel radius scales from edited radius',
    close(String(panelRadius), '40', 1.5),
    String(panelRadius)
  );
}

export async function verifyPlaygroundEditor(page: Page, ctx: Ctx) {
  check(
    ctx,
    'editor canvas follows edited font and background tokens',
    (await computed(page, '[data-editor-canvas]', 'background-color')) ===
      (await resolvedColor(page, '--background')) &&
      (await computed(page, '.playground-editor', 'font-family')).includes(
        'Georgia'
      )
  );
  check(
    ctx,
    'editor content inherits edited foreground and font',
    (await computed(page, '[data-lexical-editor]', 'color')) ===
      (await resolvedColor(page, '--foreground')) &&
      (await computed(page, '[data-lexical-editor]', 'font-family')).includes(
        'Georgia'
      )
  );
  check(
    ctx,
    'editor toolbar receives custom CSS',
    (await computed(page, '.playground-toolbar', 'border-top-width')) ===
      '3px' &&
      (await computed(page, '.playground-toolbar', 'border-top-color')) ===
        (await resolvedColor(page, '--accent'))
  );
  await shot(page, ctx, 'themes-playground-custom', false);
}

export async function verifyExamplesNavigation(page: Page, ctx: Ctx) {
  await page.goto(`${base}/examples?scheme=light`, {
    waitUntil: 'networkidle',
  });
  await page.locator('.docs-article h1').waitFor();
  await page.locator('[data-lexical-editor]').first().waitFor();
  check(
    ctx,
    'examples inherit custom tokens and fonts',
    (await tokenValue(page, '--accent')) === LIGHT_ACCENT &&
      (await tokenValue(page, '--background')) === LIGHT_BACKGROUND &&
      (await computed(page, '[data-lexical-editor]', 'font-family')).includes(
        'Georgia'
      )
  );
  await shot(page, ctx, 'themes-examples-custom', false);
}
