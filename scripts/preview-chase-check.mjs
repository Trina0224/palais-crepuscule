// Optional WebGL acceptance: npm install --no-save playwright @sparticuz/chromium
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import cr from '@sparticuz/chromium';
const {chromium}=createRequire(import.meta.url)('playwright');
const source=await readFile(new URL('../worker.js',import.meta.url));
const worker=(await import('data:text/javascript;base64,'+source.toString('base64'))).default;
const html=(await worker.fetch().text()).replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/three/')
 .replace('const keys=new Set()', 'const camState=()=>[...cam.position.toArray(),...orbit.target.toArray(),...cam.quaternion.toArray(),...cam.projectionMatrix.toArray()];structureButton.addEventListener("click",()=>{window.__cameraBefore=camState()},true);structureButton.addEventListener("click",()=>{window.__cameraAfter=camState()});window.__stairCheck=()=>({draw:r.info.render.calls,bath:!!bathTrial?.visible,garden:!!gardenTrial?.visible,closedChase:!!bathTrial?.children.some(o=>o.userData.bathRole==="closed chase reservation"&&o.visible),floor:sel.value,legacy:legacy.every(o=>o.visible),pose:cam.position.toArray(),view:cam.projectionMatrix.toArray(),structure:skeleton.visible,joined:!!joinedTrial?.visible});const keys=new Set()');
const server=createServer(async(req,res)=>{
 try{
  if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);}
  else if(/^\/three\/[a-zA-Z0-9._/-]+\.js$/.test(req.url)&&!req.url.includes('..')){res.setHeader('Content-Type','text/javascript');res.end(await readFile(new URL('../node_modules'+req.url,import.meta.url)));}
  else{res.statusCode=404;res.end();}
 }catch(e){res.statusCode=500;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 for(const mobile of process.argv.includes('--mobile')?[true]:process.argv.includes('--desktop')?[false]:[false,true]){
  const browser=await chromium.launch({executablePath:await cr.executablePath(),args:cr.args,headless:true});
  try{
   const viewport=mobile?{width:390,height:844}:{width:1120,height:800};
   const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const $=id=>page.locator('#'+id),press=id=>mobile?$(id).tap():$(id).click();
   const probe=()=>page.evaluate(()=>{const {draw,...p}=window.__stairCheck();return p;});
   const sameView=async(after,before)=>{
    // Compare camera synchronously across the input handler; OrbitControls may
    // still receive animation-frame updates left over from the exterior drag.
    const {pose:a,...rest}=after,{pose:b,...old}=before;
    assert.deepEqual(rest,old);
    const [one,two]=await page.evaluate(()=>[window.__cameraBefore,window.__cameraAfter]);
    assert(one&&two);assert.deepEqual(one,two);
   };
   const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const shot=async name=>{if(process.env.PALAIS_CHASE_ARTIFACTS)await page.screenshot({path:process.env.PALAIS_CHASE_ARTIFACTS+'/'+(mobile?'touch':'desktop')+'-'+name+'.png'});};
   await page.goto('http://127.0.0.1:'+server.address().port);
   await page.waitForFunction(()=>window.__stairCheck?.().draw>0);
   await press('structure');assert(!await $('chase6FReport').isVisible());
   await $('floorSelect').selectOption('6F');await press('planAlignment');await settle();
   const p=await probe();assert(p.floor==='6F'&&p.structure&&!p.legacy&&!p.joined&&!p.bath);
   assert(await $('chase6FReport').isVisible());
   const card=await $('alignmentCard').innerText();
   assert(card.includes('7.36 m')&&card.includes('原尺度樓板覆蓋 0.00 m²')&&card.includes('不能據此開孔'));
   assert(await page.locator('[data-layer="chase-6f"]').count()===1);
   await $('chase6FReport').scrollIntoViewIfNeeded();await shot('chase');
   await press('structure');await settle();assert(!await $('floorControls').isVisible());await sameView(await probe(),p);
   await press('structure');await settle();await sameView(await probe(),p);assert(await $('chase6FReport').isVisible());
   await $('floorSelect').selectOption('5F');assert(!await $('chase6FReport').isVisible());
   await press('bath5F');assert((await probe()).bath);await press('joined5F');await press('walk5F');
   assert(await $('exitWalk5F').isVisible());await press('exitWalk5F');
   await press('outside');assert((await probe()).legacy);assert.deepEqual(errors,[]);
   console.log(mobile?'390×844 Chromium touch':'Desktop Chromium','6F report, retained selected view, original 5F bath and walk and legacy exterior passed.');
  }finally{await browser.close();}
 }
}finally{await new Promise(r=>server.close(r));}
