import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const [base,out]=process.argv.slice(2);
assert(/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base));
mkdirSync(out,{recursive:true});
const b=await chromium.launch();
const records=[],failures=[];
for (const width of (process.env.WIDTHS||'390 320').split(' ').map(Number))
for (const height of (process.env.HEIGHTS||'844 568').split(' ').map(Number))
for (const colorScheme of (process.env.SCHEMES||'light dark').split(' '))
for (const start of ['hero','shadcn']){
  const p=await b.newPage({viewport:{width,height},colorScheme,isMobile:true,hasTouch:true});
  p.setDefaultTimeout(7000);
  const peer=start==='hero'?'shadcn':'hero';
  try{
    await p.goto(base+'/zh-CN/playground'+(start==='hero'?'':'?ui=shadcn'));
    await p.waitForSelector('#root[data-ready] .site-menu-trigger');
    for(const [index,library] of [start,peer,start].entries()){
      const key=[width,height,colorScheme,start,index,library].join('-');
      if(index){await p.locator('.library-switch [aria-pressed=false]:visible').first().tap();await p.waitForSelector('html[data-library='+library+']')}
      await p.locator('.site-menu-trigger').tap();
      await p.locator('.site-drawer-theme-trigger').tap();
      const link=p.locator('.theme-guide-link');
      await link.waitFor();await p.waitForTimeout(380);
      if(height<800){
        await p.locator('.theme-vibrant input').focus();await p.keyboard.press('Tab');
        assert(await link.evaluate(el=>document.activeElement===el),'Tab did not reach Edit theme');
        await p.waitForTimeout(250);
      }
      const info=await p.evaluate(()=>{
        const rect=s=>{const el=document.querySelector(s),r=el.getBoundingClientRect();return [r.top,r.height,r.bottom,el.scrollHeight,el.clientHeight].map(Math.round)};
        const colors=['--success','--danger','--warning','--foreground'].map(n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim());
        const box=document.querySelector('.theme-guide-link'),r=box.getBoundingClientRect();
        return {popup:rect('.theme-popover'),dialog:rect('.theme-dialog'),link:rect('.theme-guide-link'),colors,hit:[r.top+1,r.bottom-1].every(y=>box.contains(document.elementFromPoint(r.left+r.width/2,y)))};
      });
      records.push({key,...info});console.log(key,JSON.stringify(info));
      await p.screenshot({path:out+'/'+key+'.png'});
      if(!info.hit||info.popup[0]<0||info.popup[2]>height||info.link[0]<info.popup[0]+4||info.link[2]>info.popup[2]-4||info.colors.some(c=>!c)||(height>=800&&info.popup[3]>info.popup[4]+1)) failures.push(key);
      await p.keyboard.press('Escape');await p.locator('.theme-popover').waitFor({state:'detached'});
      await p.waitForFunction(()=>document.querySelector('.site-drawer-theme-trigger')?.getAttribute('aria-expanded')==='false'&&!document.querySelector('.docs-drawer')?.closest('[inert]'));
      await p.keyboard.press('Escape');await p.locator('.docs-drawer').waitFor({state:'detached'});
    }
  }catch(e){failures.push([width,height,colorScheme,start,e.message.slice(0,150)]);console.error('FAIL',failures.at(-1))}
  finally{await p.close();writeFileSync(out+'/geometry.json',JSON.stringify(records,null,2))}
}
await b.close();assert.deepEqual(failures,[]);
