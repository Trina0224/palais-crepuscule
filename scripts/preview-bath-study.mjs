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
   const shot=async name=>{if(process.env.PALAIS_BATH_ARTIFACTS)await page.screenshot({path:process.env.PALAIS_BATH_ARTIFACTS+'/'+(mobile?'touch':'desktop')+'-'+name+'.png'});};
   await page.goto('http://127.0.0.1:'+server.address().port);
   await page.waitForFunction(()=>window.__stairCheck?.().draw>0);
   await press('structure');assert(!await $('bath5F').isVisible());
   await $('floorSelect').selectOption('5F');await press('bath5F');await settle();
   const p=await probe();assert(p.bath&&p.floor==='5F'&&!p.garden&&!p.legacy&&!p.structure&&!p.joined&&p.closedChase);
   assert((await $('floorInfo').innerText()).includes('未穿樓板'));assert(!await $('walk5F').isVisible());
   await press('structure');await settle();assert(!await $('floorControls').isVisible());await sameView(await probe(),p);
   await shot('bath');await press('structure');await settle();await sameView(await probe(),p);
   assert.equal(await $('bath5F').innerText(),'返回 5F 規劃');
   await press('bath5F');assert((await probe()).structure&&!(await probe()).bath);
   await press('bath5F');await press('joined5F');assert((await probe()).joined&&!(await probe()).bath);await press('walk5F');
   assert(await $('exitWalk5F').isVisible());await press('exitWalk5F');
   await $('floorSelect').selectOption('4F');assert(!await $('bath5F').isVisible());await press('garden4F');assert((await probe()).garden&&!(await probe()).bath);
   await press('outside');assert((await probe()).legacy&&!(await probe()).garden);assert.deepEqual(errors,[]);
   console.log(mobile?'390×844 Chromium touch':'Desktop Chromium','5F bath, unchanged camera/floor on panel collapse, 5F walk, 4F study and legacy exterior passed.');
  }finally{await browser.close();}
 }
}finally{await new Promise(r=>server.close(r));}
