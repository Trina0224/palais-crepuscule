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
 .replace('const keys=new Set()',`window.__receptionProbe=()=>({render:r.info.render.calls,cam:cam.position.toArray(),target:orbit.target.toArray(),quaternion:cam.quaternion.toArray(),offset:!!cam.view?.enabled,trial:!!palaceLobbyTrial?.visible,root:palaceLobbyTrial?.uuid,scene:palaceLobbyTrial?.children.map(o=>o.name),legacy:legacy.every(o=>o.visible),structure:skeleton.visible,walk:walking5F?.launch.id??null,local:walking5F?.world.local?.(walking5F.pos)?.toArray(),phase:walking5F?.reception});const keys=new Set()`);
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
   const probe=()=>page.evaluate(()=>window.__receptionProbe());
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
      const deadline=Date.now()+20000;let p;
      do{await page.waitForTimeout(70);p=await probe();if(stop(p.local??[]))return p;}while(Date.now()<deadline);
      assert.fail(key+' stop was not reached: '+JSON.stringify(p));
    }finally{if(mobile)await touch('touchEnd');else await page.keyboard.up(key);}
   };
   await page.goto('http://127.0.0.1:'+server.address().port);
   await page.waitForFunction(()=>window.__receptionProbe?.().render>0);
   await press('structure');await page.selectOption('#floorSelect','1F');const plan=await probe();
   assert(!await loc('walkReception1F').isVisible());await press('palaceLobby1F');
   const trial=await probe();assert(trial.trial&&!trial.legacy&&!trial.structure&&trial.offset);
   for(const name of ['physical slab','concierge desk','waiting bench','wayfinding sign','closed waiting edge'])assert(trial.scene.includes(name),name);
   assert(await loc('walkReception1F').isVisible());
   await press('structure');assert(!await loc('floorControls').isVisible());assert((await probe()).trial);
   await press('structure');assert.equal((await probe()).root,trial.root);
   await drag();await page.waitForTimeout(1200);
   const cutaway=await probe();assert(delta(trial,cutaway,'cam')>1);
   if(process.env.PALAIS_RECEPTION_ARTIFACTS)await page.screenshot({path:process.env.PALAIS_RECEPTION_ARTIFACTS+'/'+(mobile?'touch':'desktop')+'-reception-cutaway.png'});
   await page.evaluate(()=>document.getElementById('walkReception1F').addEventListener('click',()=>{window.__atWalkLaunch=window.__receptionProbe();},{capture:true,once:true}));
   await press('walkReception1F');const atLaunch=await page.evaluate(()=>window.__atWalkLaunch);const start=await probe();
   assert(start.trial&&start.walk==='walkReception1F'&&!start.offset&&await loc('exitWalk5F').isVisible());
   assert(Math.abs(start.cam[1]-1.64)<1e-7&&Math.abs(start.local[0]+25)<1e-7&&start.phase===1);
   const desk=await hold('d',([x])=>x< -27.78);assert.equal(desk.phase,2);
   // An extra hold cannot push the avatar outside the bounded reception bay.
   if(!mobile){await page.keyboard.down('d');await page.waitForTimeout(850);await page.keyboard.up('d');assert((await probe()).local[0]>=-27.891);}
   await hold('a',([x])=>x> -24.95);
   const door=await hold('w',([, ,z])=>z> -2.68);
   assert(door.local[2]<=-2.5599&&door.local[2]-start.local[2]>7.5);
   const wait=await hold('d',([x])=>x< -27.64);assert.equal(wait.phase,3);
   if(process.env.PALAIS_RECEPTION_ARTIFACTS)await page.screenshot({path:process.env.PALAIS_RECEPTION_ARTIFACTS+'/'+(mobile?'touch':'desktop')+'-reception-wait.png'});
   await hold('a',([x])=>x> -24.95);
   const back=await hold('s',([, ,z])=>z< -10.22);assert.equal(back.phase,4);assert(back.local[2]>=-10.991);
   if(mobile)await press('exitWalk5F');else await page.keyboard.press('Escape');
   const recovered=await probe();assert(recovered.trial&&!recovered.walk&&recovered.root===trial.root);equalView(atLaunch,recovered);
   await drag();await press('palaceLobby1F');const restored=await probe();assert(!restored.trial&&restored.structure);equalView(plan,restored);
   for(const floor of ['2F','3F']){await page.selectOption('#floorSelect',floor);assert(!await loc('palaceLobby1F').isVisible()&&!await loc('walkReception1F').isVisible());}
   await page.selectOption('#floorSelect','5F');
   for(const [trigger,starts] of [['sharedGuest5F',['walkShared5F']],['bath5F',['walkLobbyC01','walkBathC01']],['bathC02',['walkLobbyC02','walkC02']],['joined5F',['walk5F']]]){
    await press(trigger);for(const start of starts){await press(start);assert.equal((await probe()).walk,start);await press('exitWalk5F');}
   }
   await press('outside');assert((await probe()).legacy&&!(await probe()).trial);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({viewport:mobile?'390×844 Chromium touch':'desktop Chromium',desk:desk.local,door:door.local,waiting:wait.local,return:back.local,exactRestoration:true,oldWalkStarts:6,exterior:true,appErrors:errors}));
  }finally{await browser.close();}
 }
}finally{await new Promise(r=>server.close(r));}
