/** Verify that an inner portal can navigate out of the mobile drawer. */
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const [base, out]=process.argv.slice(2);
assert(/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base));
mkdirSync(out,{recursive:true});
const browser=await chromium.launch();
const results=[];
const failures=[];
async function verify(width,colorScheme,library,input){
  const key=[width,colorScheme,library,input].join('-');
  const page=await browser.newPage({viewport:{width,height:844},colorScheme,isMobile:true,hasTouch:true});
  page.setDefaultTimeout(6500);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const suffix=library==='hero'?'':'?ui=shadcn';
  const menu=page.locator('.site-menu-trigger:visible');
  const trigger=page.locator('.site-drawer-theme-trigger');
  const drawer=page.locator('.docs-drawer');
  const popover=page.locator('.theme-dialog');
  const activate=async locator=>{
    if(input==='touch') await locator.tap();
    else {await locator.focus();await locator.press('Enter');}
  };
  const open=async()=>{await activate(menu);await drawer.waitFor();await activate(trigger);await popover.waitFor()};
  const close=async()=>{
    await page.keyboard.press('Escape');await popover.waitFor({state:'detached'});
    assert(await drawer.isVisible());
    await page.keyboard.press('Escape');await drawer.waitFor({state:'detached'});
  };
  const inspect=()=>page.evaluate(()=>{
    const login=document.querySelector('.site-header-cta');
    const hit=el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
    const content=document.querySelector('#content');
    return {path:location.pathname+location.search,drawers:document.querySelectorAll('.docs-drawer-backdrop,.docs-drawer,.theme-popover').length,
      inert:!!content.closest('[inert],[aria-hidden=true]'),locked:getComputedStyle(document.documentElement).overflowY==='hidden',
      login:hit(login),focus:document.activeElement?.className?.toString().slice(0,85)};
  });
  async function target(path){
    await page.waitForURL(base+'/zh-CN/'+path+suffix);
    await page.locator(path==='themes'?'.studio':'.styles-page').waitFor();
    await page.waitForTimeout(process.env.BASELINE?4200:480);
    const state=await inspect();
    if(path==='themes'){
      const row=page.locator('.stage:visible [role=toolbar] [class*="/toolbar:gap-x-1"]').first();
      await row.waitFor();
      state.toolbar=await row.evaluate(el=>({gap:getComputedStyle(el).columnGap,width:el.scrollWidth}));
      assert.equal(state.toolbar.gap,'4px',JSON.stringify(state));
    }
    results.push({key,...state});
    assert.equal(state.drawers,0,JSON.stringify(state));
    assert(state.login&&!state.inert&&!state.locked,JSON.stringify(state));
    const control=page.locator(path==='themes'?'.studio [role=tab]:visible':'.style-jump a:visible').first();
    await control.focus();assert(await control.evaluate(el=>el===document.activeElement));
    if(path==='themes'){
      const tab=page.locator('.studio [role=tab]:visible').nth(1);
      await activate(tab);await page.waitForFunction(()=>document.querySelectorAll('.studio [role=tab]')[1]?.getAttribute('aria-selected')==='true');
      await activate(control);
    }
    if(path==='themes'){
      const stage=page.locator('.stage:visible').first();
      await stage.evaluate(el=>{el.scrollTop=0});
      await page.mouse.move(48,470);
      await page.mouse.wheel(0,220);
      await page.waitForFunction(()=>[...document.querySelectorAll('.stage')].some(el=>el.scrollTop>0));
      await stage.evaluate(el=>{el.scrollTop=0});
    }else{
      await page.mouse.move(3,480);await page.mouse.wheel(0,280);
      await page.waitForFunction(()=>scrollY>0);
    }
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await page.waitForTimeout(400);
    await open();await close();
  }
  try{
    await page.goto(base+'/zh-CN/components'+suffix);
    await page.waitForSelector('#root[data-ready] .styles-page');
    await open();await close();await open();
    await activate(page.locator('.theme-guide-link'));
    await target('themes');
    await page.screenshot({path:out+'/'+key+'.png'});
    await page.goBack();await target('components');
    await page.goForward();await target('themes');
    // On a local static preview, export fails without sending any email.
    // A mobile user must be able to dismiss that persistent alert without hover.
    await page.goto(base+'/zh-CN/blocks/email-editor'+suffix);
    await page.route('**/api/email/export',route=>route.fulfill({status:503,json:{}}));
    await activate(page.locator('.email-copy-primary'));
    const toast=page.locator('[data-slot=toast],.toast').first();
    await toast.waitFor();
    await activate(toast.locator('[data-slot=toast-close]'));
    await toast.waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    console.log('PASS',key);
  }catch(e){failures.push(key);console.error('FAIL',key,e.message.slice(0,380),await inspect().catch(()=>null),errors);await page.screenshot({path:out+'/'+key+'-failure.png'}).catch(()=>{});}
  finally{await page.close();writeFileSync(out+'/navigation.json',JSON.stringify(results,null,2))}
}
try{
  for(const width of (process.env.WIDTHS||'320 390').split(' '))
    for(const scheme of (process.env.SCHEMES||'dark light').split(' '))
      for(const lib of (process.env.LIBS||'shadcn hero').split(' '))
        for(const input of (process.env.INPUTS||'touch keyboard').split(' '))await verify(+width,scheme,lib,input);
}finally{await browser.close()}
assert.deepEqual(failures,[]);
