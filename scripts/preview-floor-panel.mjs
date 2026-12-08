// Optional Chromium regression: npm install --no-save playwright @sparticuz/chromium
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import cr from '@sparticuz/chromium';
const {chromium}=createRequire(import.meta.url)('playwright');
const baseline=process.argv.find(a=>a.startsWith('--baseline='))?.slice('--baseline='.length);
const source=await readFile(new URL('../'+(baseline||'worker.js'),import.meta.url));
const worker=(await import('data:text/javascript;base64,'+source.toString('base64'))).default;
const html=(await worker.fetch().text()).replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/three/')
 .replace('const keys=new Set()', 'window.__floorPanelProbe=()=>({camera:cam.position.toArray(),target:orbit.target.toArray(),quaternion:cam.quaternion.toArray(),projection:cam.projectionMatrix.toArray(),floor:sel.value,layout:layoutMode,structure:skeleton.visible,joined:!!joinedTrial?.visible,legacy:legacy.every(o=>o.visible),walking:!!walking5F,draw:r.info.render.calls});const keys=new Set()');
assert(html.includes('window.__floorPanelProbe'));
const server=createServer(async(req,res)=>{
 try{
  if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);}
  else if(/^\/three\/[a-zA-Z0-9._/-]+\.js$/.test(req.url)&&!req.url.includes('..')){res.setHeader('Content-Type','text/javascript');res.end(await readFile(new URL('../node_modules'+req.url,import.meta.url)));}
  else{res.statusCode=404;res.end();}
 }catch(e){res.statusCode=500;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const allProfiles=[[390,844,true],[320,568,true],[844,390,true],[1100,780,false]];
const chosen=process.argv.find(a=>a.startsWith('--viewport='))?.slice('--viewport='.length);
const profiles=baseline?[allProfiles[0]]:chosen?allProfiles.filter(([w,h])=>chosen===w+'x'+h):allProfiles;
assert(profiles.length);
try{
 for(const [width,height,mobile] of profiles){
  const browser=await chromium.launch({executablePath:await cr.executablePath(),args:cr.args,headless:true});
  try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>window.__floorPanelProbe?.().draw>0);
  const $=id=>page.locator('#'+id),btn=$('structure'),panel=$('floorControls'),sel=$('floorSelect');
  const probe=()=>page.evaluate(()=>{const {draw,...s}=window.__floorPanelProbe();return s;});
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const press=loc=>mobile?loc.tap():loc.click();
  const select=async f=>sel.selectOption(f);
  await press(btn);await select('5F');await press($('joined5F'));await settle();
  if(baseline){
   assert(await panel.isVisible());assert((await probe()).joined);
   await press(btn);await settle();
   assert(await panel.isVisible());assert(!(await probe()).joined);
   console.log('v0.15.0 baseline reproduced on touch: second tap keeps panel open and resets the joined scene.');continue;
  }
  assert.equal(await btn.getAttribute('aria-controls'),'floorControls');
  assert.equal(await btn.getAttribute('aria-expanded'),'true');assert.equal(await btn.textContent(),'收起樓層面板');assert(await $('walk5F').isVisible());
  const b=await btn.boundingBox(),p=await panel.boundingBox(),s=await sel.boundingBox();
  const panelSize=await panel.evaluate(e=>({offset:e.clientWidth,scroll:e.scrollWidth}));
  assert(b.height>=44 && b.y+b.height<=p.y);
  assert(p.x>=0 && p.y+p.height<=height && p.x+p.width<=width);
  assert(s.x+s.width<=width);assert(panelSize.scroll<=panelSize.offset+1);
  const scene=await probe();assert(scene.joined);
  if(mobile) await btn.tap();else {await btn.focus();await page.keyboard.press('Enter');}
  assert.equal(await btn.getAttribute('aria-expanded'),'false');assert.equal(await btn.textContent(),'展開樓層面板');
  assert(!await panel.isVisible());assert(!await $('walk5F').isVisible());await settle();assert.deepEqual(await probe(),scene);
  const hit=await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.tagName,{x:Math.min(width-10,p.x+p.width/2),y:Math.min(height-8,p.y+8)});
  assert.equal(hit,'CANVAS');
  if(mobile&&width===390&&process.env.PALAIS_PANEL_ARTIFACTS) await page.screenshot({path:process.env.PALAIS_PANEL_ARTIFACTS+'/collapsed-390.png'});
  if(mobile) await btn.tap();else await page.keyboard.press('Space');
  assert.equal(await btn.getAttribute('aria-expanded'),'true');assert(await $('walk5F').isVisible());await settle();assert.deepEqual(await probe(),scene);
  if(mobile&&width===390&&process.env.PALAIS_PANEL_ARTIFACTS) await page.screenshot({path:process.env.PALAIS_PANEL_ARTIFACTS+'/open-390.png'});
  await press($('walk5F'));assert((await probe()).walking);assert(!await btn.isVisible());
  if(mobile) await $('exitWalk5F').tap();else await page.keyboard.press('Escape');
  await settle();assert(!(await probe()).walking);assert((await probe()).joined);assert(await panel.isVisible());
  await press($('joined5F'));await select('6F');await press($('cut3D'));await settle();
  const planning=await probe();assert.equal(planning.layout,'3d');assert.equal(planning.floor,'6F');
  if(mobile){await btn.tap();await btn.tap();}
  else {
   await $('cut3D').focus();await page.keyboard.press('Escape');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'structure');
   assert(!await panel.isVisible());await page.keyboard.press('Enter');
  }
  await settle();assert.deepEqual(await probe(),planning);assert(!await $('walk5F').isVisible());
  // The existing long card can scroll while the collapse button remains outside it.
  await select('4F');await press($('cutPlan'));await press($('planAlignment'));
  if(mobile&&width===320){
   const box=await panel.boundingBox(), before=await panel.evaluate(e=>({max:e.scrollHeight-e.clientHeight,top:e.scrollTop}));
   assert(before.max>20);
   const cdp=await page.context().newCDPSession(page),x=box.x+box.width/2,y=box.y+box.height-17;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*13}]});await settle();}
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.waitForFunction(old=>document.getElementById('floorControls').scrollTop>old,before.top,{timeout:8000});
   assert.equal(await $('alignmentCard').evaluate(e=>getComputedStyle(e).overflow),'visible');
   const after=await btn.boundingBox();assert.equal(after.y,b.y);
  }
  await press($('outside'));assert(!await panel.isVisible());assert.equal(await btn.getAttribute('aria-expanded'),'false');assert.equal(await btn.textContent(),'樓層 / 結構規劃');assert((await probe()).legacy);
  assert.deepEqual(errors,[]);
  console.log((mobile?'Touch':'Desktop keyboard')+' '+width+'×'+height+': panel collapse/reopen, exact camera + mode retention, walk/exit, exterior and viewport bounds passed.');
  }finally{await browser.close();}
 }
}finally{await new Promise(r=>server.close(r));}
