// Actual Chromium/WebGL interaction with the exact committed Worker (local).
// npm install --no-save playwright @sparticuz/chromium
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import cr from '@sparticuz/chromium';
const {chromium}=createRequire(import.meta.url)('playwright');
const source=await readFile(new URL('../worker.js',import.meta.url));
const worker=(await import('data:text/javascript;base64,'+source.toString('base64'))).default;
const html=(await worker.fetch().text())
 .replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/three/')
 .replace('const keys=new Set()',`window.__hotelArrivalProbe=()=>({render:r.info.render.calls,cam:cam.position.toArray(),target:orbit.target.toArray(),quaternion:cam.quaternion.toArray(),offset:!!cam.view?.enabled,hotel:!!hotelArrivalStage,active:hotelArrivalStage?.root.visible,root:hotelArrivalStage?.root.uuid,scene:hotelArrivalStage?.root.children.map(o=>o.name),original:hotelArrivalStage?.preserveComponents.every(o=>!o.visible),state:walking5F?.hotelArrival,legacy:legacy.every(o=>o.visible),structure:skeleton.visible,walk:walking5F?.launch.id??null,local:walking5F?.world.local?.(walking5F.pos)?.toArray(),phase:walking5F?.hotelArrival});const keys=new Set()`);
const server=createServer(async(req,res)=>{
 try{
  if(req.url==='/'){res.setHeader('content-type','text/html');res.end(html);}
  else if(/^\/three\/[a-zA-Z0-9._/-]+\.js$/.test(req.url)&&!req.url.includes('..')){res.setHeader('content-type','text/javascript');res.end(await readFile(new URL('../node_modules'+req.url,import.meta.url)));}
  else{res.statusCode=404;res.end();}
 }catch(e){res.statusCode=500;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 for(const mobile of (process.argv.includes('--mobile')?[true]:process.argv.includes('--desktop')?[false]:[false,true])){
  const browser=await chromium.launch({executablePath:await cr.executablePath(),args:cr.args,headless:true});
  try{
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:780},hasTouch:mobile,isMobile:mobile});
   const cdp=mobile?await page.context().newCDPSession(page):null,errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   page.on('console',m=>{if(m.text().includes('Native 1F entrance not enabled'))errors.push(m.text());});
   const probe=()=>page.evaluate(()=>window.__hotelArrivalProbe());
   const loc=id=>page.locator('#'+id);
   const press=id=>mobile?loc(id).tap():loc(id).click();
   const delta=(a,b,k)=>Math.hypot(...a[k].map((v,i)=>v-b[k][i]));
   const equalView=(a,b)=>{for(const k of ['cam','target','quaternion'])assert(delta(a,b,k)<1e-7,k+': '+JSON.stringify([a[k],b[k]]));assert.equal(a.offset,b.offset);};
   const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y}]});
   const drag=async()=>{
    const x=mobile?185:520,y=mobile?692:615;
    if(mobile){
     await touch('touchStart',x,y);
     for(let i=1;i<=5;i++)await touch('touchMove',x+16*i,y-5*i);
     await touch('touchEnd');
    }else{
     await page.mouse.move(x,y);await page.mouse.down();
     try{await page.mouse.move(x+132,y-37,{steps:7});}finally{await page.mouse.up();}
    }
   };
   const hold=async(key,stop)=>{
    const map={w:'Forward',a:'Left',s:'Back',d:'Right'};
    if(mobile){const b=await loc('walk'+map[key]).boundingBox();await touch('touchStart',b.x+b.width/2,b.y+b.height/2);}
    else await page.keyboard.down(key);
    try{
      const deadline=Date.now()+50000;let p;
      do{await page.waitForTimeout(70);p=await probe();if(stop(p.local??[]))return p;}while(Date.now()<deadline);
      assert.fail(key+' stop was not reached: '+JSON.stringify(p));
    }finally{if(mobile)await touch('touchEnd');else await page.keyboard.up(key);}
   };
   await page.goto('http://127.0.0.1:'+server.address().port);
   await page.waitForFunction(()=>window.__hotelArrivalProbe?.().render>0);
   const ext=await probe();assert(ext.hotel&&ext.active&&ext.legacy&&ext.original,JSON.stringify({ext,errors}));
   for(const name of ['physical slab','exterior approach slab','hotel portal west jamb','hotel portal east jamb','hotel portal header','hotel exterior skirting','concierge desk','waiting bench'])assert(ext.scene.includes(name),name);
   assert(await loc('walkHotelArrival1F').isVisible());
   await page.evaluate(()=>document.getElementById('walkHotelArrival1F').addEventListener('click',()=>{window.__atWalkLaunch=window.__hotelArrivalProbe();},{capture:true,once:true}));
   await press('walkHotelArrival1F');const atLaunch=await page.evaluate(()=>window.__atWalkLaunch);const start=await probe();
   assert(start.legacy&&start.root===ext.root&&!start.structure&&start.walk==='walkHotelArrival1F'&&!start.offset&&await loc('exitWalk5F').isVisible());
   assert(Math.abs(start.cam[1]-1.64)<1e-7&&Math.abs(start.local[0]+25)<1e-7&&start.local[2]<-15.65&&start.phase===1);
   if(process.env.PALAIS_HOTEL_ARTIFACTS)await page.screenshot({path:process.env.PALAIS_HOTEL_ARTIFACTS+'/'+(mobile?'touch':'desktop')+'-hotel-entrance.png'});
   const enter=await hold('w',([, ,z])=>z> -10.53);assert.equal(enter.phase,2);
   const desk=await hold('d',([x])=>x< -27.64);assert.equal(desk.phase,3);
   assert(desk.root===ext.root&&!desk.structure&&desk.legacy);
   await hold('a',([x])=>x> -24.95);
   const door=await hold('w',([, ,z])=>z> -6.51);
   assert(door.local[2]<=-6.3599&&door.root===ext.root&&door.legacy);
   const wait=await hold('d',([x])=>x< -27.64);assert.equal(wait.phase,4);
   await hold('a',([x])=>x> -24.95);
   const back=await hold('s',([, ,z])=>z< -14.30);
   assert.equal(back.phase,5);assert(back.local[2]>=-16.291&&back.root===ext.root&&back.legacy);
   if(mobile)await press('exitWalk5F');else await page.keyboard.press('Escape');
   const recovered=await probe();assert(recovered.hotel&&!recovered.walk&&recovered.root===ext.root);equalView(atLaunch,recovered);
   await press('structure');await page.selectOption('#floorSelect','1F');assert(!await loc('walkHotelArrival1F').isVisible());
   const plan=await probe();
   await press('palaceLobby1F');assert(await loc('walkReception1F').isVisible());
   await press('structure');assert(!await loc('floorControls').isVisible());
   await press('structure');assert(await loc('walkReception1F').isVisible());
   await drag();await press('palaceLobby1F');const restored=await probe();assert(restored.structure);equalView(plan,restored);
   for(const floor of ['2F','3F']){await page.selectOption('#floorSelect',floor);assert(!await loc('palaceLobby1F').isVisible()&&!await loc('walkReception1F').isVisible());}
   await page.selectOption('#floorSelect','5F');
   for(const [trigger,starts] of [['sharedGuest5F',['walkShared5F']],['bath5F',['walkLobbyC01','walkBathC01']],['bathC02',['walkLobbyC02','walkC02']],['joined5F',['walk5F']]]){
    await press(trigger);for(const start of starts){await press(start);assert.equal((await probe()).walk,start);await press('exitWalk5F');}
   }
   await press('outside');assert((await probe()).legacy&&await loc('walkHotelArrival1F').isVisible());
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({viewport:mobile?'390×844 Chromium touch':'desktop Chromium',desk:desk.local,door:door.local,waiting:wait.local,return:back.local,exactRestoration:true,oldWalkStarts:6,exterior:true,appErrors:errors}));
  }finally{await browser.close();}
 }
}finally{await new Promise(r=>server.close(r));}
