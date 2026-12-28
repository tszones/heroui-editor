/** Run against a prerendered preview. Never logs in or submits a form. */
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const base = process.argv[2];
assert(/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base));
const out = process.argv[3];
mkdirSync(out, {recursive:true});
const browser = await chromium.launch();
const issues = [];
const libraries = ['hero','shadcn'];
const toggle = async (page, library) => {
  await page.locator('.library-switch:visible button').nth(libraries.indexOf(library)).click();
  await page.waitForFunction(id => document.documentElement.dataset.library === id, library);
};
async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const running = document.getAnimations().filter(a => a.playState === 'running' && a.effect.getTiming().iterations === 1);
    await Promise.race([Promise.allSettled(running.map(a=>a.finished)), new Promise(resolve=>setTimeout(resolve,250))]);
  });
  await page.waitForTimeout(120);
}
async function inspect(page, file, selectors) {
  if(page.viewportSize().width>500) await page.mouse.move(1,1);
  await settle(page);
  const result = await page.evaluate(selectors => {
    const snapshot = {};
    for (const selector of selectors) {
      const element = [...document.querySelectorAll(selector)].find(el => el.getClientRects().length);
      if (!element) throw Error('Missing ' + selector);
      const {x,y,width,height} = element.getBoundingClientRect();
      const hit = document.elementFromPoint(x+width/2,y+height/2);
      const computed = getComputedStyle(element);
      const style = {};
      for (const key of ['color','backgroundColor','borderRadius','borderColor','boxShadow','fontFamily','fontSize','fontWeight','padding','outline','position','display','overflow','opacity']) style[key] = computed[key];
      snapshot[selector] = {rect:[x,y,width,height].map(Math.round), hit:element.contains(hit),style};
    }
    return snapshot;
  }, selectors);
  writeFileSync(file+'.json',JSON.stringify(result,null,2));
  await page.screenshot({path:file+'.png',animations:'disabled',caret:'hide'});
  return result;
}
async function snapshot(page, file, mobile, route) {
  const states = {};
  const capture = async (name, ...selectors) => {
    states[name] = await inspect(page,file+'-'+name,selectors);
  };
  const close = async selector => {
    await page.keyboard.press('Escape');
    await page.locator(selector).first().waitFor({state:'hidden'});
    await settle(page);
  };
  await page.evaluate(()=>window.scrollTo(0,0));
  if (route === 'login') {
    await page.locator('input[type=password]').waitFor();
    const email = page.locator('form:has(input[type=password]) input[type=email]');
    await email.fill('example@example.invalid');
    await page.keyboard.press('Tab');
    await page.evaluate(()=>window.scrollTo(0,0));
    await capture('form','form:has(input[type=password]) input[type=email]','input[type=password]','form:has(input[type=password]) button[type=submit]');
    return states;
  }
  if (route === 'docs/toolbar') {
    // The prerendered contenteditable is visible before Lexical owns the root.
    await page.locator('.docs-example-demo [contenteditable][data-lexical-editor]').first().waitFor();
    await capture('example','.docs-example-demo [contenteditable]','.docs-example-demo button','.library-switch button[aria-pressed=true]');
    return states;
  }
  await page.locator('.playground-editor [contenteditable=true]').first().waitFor();
  await capture('editor','.library-switch button[aria-pressed=true]','.playground-editor','.playground-editor button','.playground-presets button[aria-pressed=true]','[data-editor-checklist-visual] [data-slot=checkbox-control]');
  if(mobile) await page.locator('.site-menu-trigger:visible').tap();
  await page.locator('.theme-trigger:visible').first().click();
  await page.locator('.theme-vibrant').waitFor();
  await capture('theme','.theme-vibrant','.theme-mode-option','.theme-swatch-option','.theme-dialog');
  const hits = await page.locator('.theme-mode-option,.theme-swatch-option').evaluateAll(items=>items.map(el=>{
    const r=el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }));
  assert.deepEqual(hits,Array(14).fill(true));
  await close('.theme-dialog');
  if(mobile) await close('.docs-drawer');
  await page.keyboard.press('Control+k');
  const input=page.locator('.docs-search-dialog input');
  await input.fill('工具栏');
  await page.locator('.docs-search-result').nth(1).waitFor();
  await input.press('ArrowDown');
  await page.locator('.docs-search-result[aria-current=true]').waitFor();
  assert.equal(await page.locator('.docs-search-result').nth(1).getAttribute('aria-current'),'true');
  await page.waitForFunction(()=>{
    const e=document.querySelector('.docs-search-close');
    const r=e.getBoundingClientRect();
    return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  });
  await capture('search','.docs-search-dialog','.docs-search-footer','.docs-search-clear','.docs-search-close','.docs-search-result[aria-current=true]');
  const footer=states.search['.docs-search-footer'].rect;
  assert(footer[1]+footer[3] <= page.viewportSize().height);
  assert.equal(await page.locator('.docs-search-input-row button:visible').count(),2);
  await page.locator('.docs-search-clear').click();
  assert.equal(await input.inputValue(),'');
  await page.locator('.docs-search-close').click();
  await input.waitFor({state:'hidden'});
  if(mobile) await page.locator('.playground-mobile-only:visible').tap();
  const panel = page.locator(mobile?'.playground-drawer:visible':'.playground-panel:visible');
  const button = panel.locator('.playground-field button[aria-haspopup]').first();
  await button.click();
  await page.locator('.playground-dropdown [role=menu]').first().waitFor();
  await capture('dropdown','.playground-dropdown','[role=menu] [role^=menuitem]');
  await close('.playground-dropdown');
  const group=panel.locator('.playground-group-title').first();
  await group.click();
  const setting=panel.locator('.playground-setting').first();
  await setting.scrollIntoViewIfNeeded();
  await capture('settings','.playground-group-title','.playground-setting');
  await group.click();
  if(mobile) await close('.playground-drawer');
  await page.evaluate(()=>{for(const el of document.querySelectorAll('.playground-panel,.playground-panel-body'))el.scrollTop=0;window.scrollTo(0,0)});
  return states;
}
async function run(width, scheme, route, initial) {
  const mobile = width < 500;
  const context=await browser.newContext({viewport:{width,height:mobile?844:width===1100?700:830},colorScheme:scheme,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
  const page=await context.newPage();
  const key=[width,scheme,route.replace('/','-'),initial].join('-');
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  page.setDefaultTimeout(7000);
  try {
    await page.addInitScript(() => {
      const token={'--radius':'0.625rem'};
      localStorage.setItem('heroui-editor-custom-theme',JSON.stringify({dark:token,light:token,customCss:''}));
    });
    const url=base+'/zh-CN/'+route+'?design-system=sky'+(initial==='hero'?'':'&ui=shadcn');
    await page.goto(url);
    await page.waitForSelector('#root[data-ready] .library-switch:visible');
    await settle(page);
    const cold=await snapshot(page,out+'/'+key+'-cold',mobile,route);
    const assets=await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname).filter(x=>/^\/assets\/(hero|controls)-[\w-]{8}\.(js|css)$/.test(x)));
    assert(assets.some(path=>path.endsWith('.css')) && assets.some(path=>path.endsWith('.js')),JSON.stringify(assets));
    assert(assets.every(path=>path.startsWith(initial==='hero'?'/assets/hero-':'/assets/controls-')),JSON.stringify(assets));
    const peer=initial==='hero'?'shadcn':'hero';
    await toggle(page,peer);
    await settle(page);
    await toggle(page,initial);
    await settle(page);
    const warm=await snapshot(page,out+'/'+key+'-return',mobile,route);
    assert.deepEqual(errors,[]);
    assert.deepEqual(warm,cold);
    console.log('PASS', key, assets.join(','));
  } catch(error) {
    console.error('FAIL',key,error.message.slice(0,600),errors);
    issues.push(key);
    await page.screenshot({path:out+'/'+key+'-failed.png'}).catch(()=>{});
  } finally { await context.close(); }
}
try {
  for (const width of (process.env.WIDTHS || '1280 390 320 1100').split(' ').map(Number)) {
    for (const scheme of (process.env.SCHEMES || 'dark light').split(' ')) {
      for (const route of (process.env.ROUTES || 'playground login docs/toolbar').split(' ')) {
        for (const library of libraries) await run(width, scheme, route, library);
      }
    }
  }
} finally {await browser.close()}
assert.deepEqual(issues, []);
