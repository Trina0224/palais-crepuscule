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
 .replace('const keys=new Set()', 'const camState=()=>[...cam.position.toArray(),...orbit.target.toArray(),...cam.quaternion.toArray(),...cam.projectionMatrix.toArray()];structureButton.addEventListener("click",()=>{window.__cameraBefore=camState()},true);structureButton.addEventListener("click",()=>{window.__cameraAfter=camState()});window.__stairCheck=()=>({draw:r.info.render.calls,receiving:!!receiveTrial?.root.visible,guest:!!receiveTrial?.guest.visible,fitMeshes:receiveTrial?.guest.children.find(o=>o.name==="6F compact double bed and sliding wardrobe")?.children.filter(o=>o.isGroup).reduce((n,o)=>n+o.children.filter(m=>m.userData.guestFitRole==="solid").length,0),doorMeshes:receiveTrial?.guest.children.filter(o=>o.userData.guestEntryRole==="jamb"||o.userData.guestEntryRole==="header").length,bath:!!bathTrial?.visible,bathId:bathTrial?.visible?bathTrial.userData.room:null,c02Fit:bathTrial?.visible?bathTrial.children.find(o=>o.name==="5F-C-02 native room furniture and circulation")?.children.filter(o=>o.isGroup).length??0:0,c02Solids:bathTrial?.visible?bathTrial.children.filter(o=>["jamb","lintel","sealed reserve"].includes(o.userData.bathC02)).length:0,garden:!!gardenTrial?.visible,closedChase:!!bathTrial?.children.some(o=>o.userData.bathRole==="closed chase reservation"&&o.visible),floor:sel.value,legacy:legacy.every(o=>o.visible),pose:cam.position.toArray(),view:cam.projectionMatrix.toArray(),structure:skeleton.visible,joined:!!joinedTrial?.visible});const keys=new Set()');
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
   const shot=async name=>{if(process.env.PALAIS_FIT_C02_ARTIFACTS)await page.screenshot({path:process.env.PALAIS_FIT_C02_ARTIFACTS+'/'+(mobile?'touch':'desktop')+'-'+name+'.png'});};
   await page.goto('http://127.0.0.1:'+server.address().port);
   await page.waitForFunction(()=>window.__stairCheck?.().draw>0);
   assert((await page.locator('body').innerText()).includes('v0.15.9'));
   await press('structure');assert(!await $('bathC02').isVisible());
   await $('floorSelect').selectOption('5F');await press('bathC02');await settle();
   const p=await probe();assert(p.floor==='5F'&&p.bath&&p.bathId==='5F-C-02'&&p.c02Solids===4&&p.c02Fit===4&&!p.structure&&!p.legacy&&!p.joined);
   const report=await $('floorInfo').innerText();
   assert(['雙人床、行李架、衣櫃及備品檯','床兩側各有 1.20 m','1.30 × 2.20 m','管道預留保持封閉','未穿樓板','不開放衛浴步行'].every(word=>report.includes(word)));
   assert(!await $('walk5F').isVisible());
   await press('structure');await settle();assert(!await $('floorControls').isVisible());await sameView(await probe(),p);
   await shot('room-fit-c02');await press('structure');await settle();await sameView(await probe(),p);
   assert.equal(await $('bathC02').innerText(),'返回 5F 規劃');
   if(!mobile){await page.keyboard.press('Escape');assert(!await $('floorControls').isVisible()&&(await probe()).bath);await press('structure');}
   await press('bath5F');assert((await probe()).bathId==='5F-C-01');
   assert((await $('floorInfo').innerText()).includes('1.20 × 2.15 m'));
   await press('bathC02');assert((await probe()).bathId==='5F-C-02');
   await press('bathC02');assert(!(await probe()).bath&&(await probe()).structure);
   await press('joined5F');await press('walk5F');
   assert(await $('exitWalk5F').isVisible());if(mobile)await press('exitWalk5F');else await page.keyboard.press('Escape');
   assert(!await $('exitWalk5F').isVisible());
   await $('floorSelect').selectOption('6F');assert(!await $('bathC02').isVisible());
   await press('guest6F');assert((await probe()).guest&&!(await probe()).bath);
   assert((await $('floorInfo').innerText()).includes('1.00 m'));
   await $('floorSelect').selectOption('4F');await press('garden4F');assert((await probe()).garden);
   await press('outside');assert((await probe()).legacy);assert.deepEqual(errors,[]);
   console.log(mobile?'390×844 Chromium touch':'Desktop Chromium','C-02 furniture and bath, jambs/closed reserve, retained panel/camera, separate C-01/5F walk, 4F/6F/exterior passed.');
  }finally{await browser.close();}
 }
}finally{await new Promise(r=>server.close(r));}
