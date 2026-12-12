// Reconstruct the pinned Worker locally, enabling just the isolated candidate.
// npm install --no-save playwright @sparticuz/chromium
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import cr from '@sparticuz/chromium';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=new URL('../',import.meta.url);
const raw=await readFile(new URL('worker.js',root));
const worker=(await import('data:text/javascript;base64,'+raw.toString('base64'))).default;
const html=(await worker.fetch().text())
 .replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/three/')
 .replace("import * as T from 'three';","import * as T from 'three';import {buildHotelGrandSpecimen} from '/src/hotel-grand-arrival-1f.mjs';")
 .replace('installHotelArrival1F();const clock=',`
 const side=buildHotelArrival1F(T,wing1,wing1ArrivalBlock,hotelRearFacade,legacy,hotelArrival1FSpec,lobby1FSpec,reception1FSpec,buildPalaceLobby1F,addPalaceReception1F,makePalaceReceptionWalk1F);
 const g=buildHotelGrandSpecimen(T,{scene,wing:wing1,wingTrim:wing1Trim,side});
 g.install();
 const w=([x,y,z])=>wing1.localToWorld(new T.Vector3(x,y,z));
 const localPoint=({x,z})=>wing1.worldToLocal(new T.Vector3(x,0,z));
 const worldPoint=({x,z})=>{const v=w([x,0,z]);return {x:v.x,z:v.z};};
 const yaw=wing1.rotation.y,cos=Math.cos(yaw),sin=Math.sin(yaw);
 const world={spawn:worldPoint({x:-33.75,z:22.1}),local:localPoint,eyeY:reception1FSpec.eye,
 step:(pos,dx,dz)=>worldPoint(g.step(localPoint(pos),cos*dx-sin*dz,sin*dx+cos*dz))};
 // No change to the production Worker or its launch action. This browser
 // test uses a dedicated local-only candidate launcher and the real controller.
 const launch=document.createElement('button');launch.id='grand-candidate';launch.textContent='正門試件（本機）';document.getElementById('ui').append(launch);
 launch.onclick=()=>enterWalk5F(world,launch,yaw+Math.PI,[],true);
 window.__grand={camera:(p,t)=>{orbit.enableDamping=false;view(w(p).toArray(),w(t).toArray());r.render(scene,cam);return r.domElement.toDataURL('image/jpeg',.92);},
  status:()=>({calls:r.info.render.calls,active:!!walking5F,pos:walking5F?localPoint(walking5F.pos).toArray():null})};
 const clock=`);
const server=createServer(async(req,res)=>{
 try{
  if(req.url==='/'){res.setHeader('content-type','text/html');res.end(html);}
  else if(req.url==='/src/hotel-grand-arrival-1f.mjs'){res.setHeader('content-type','text/javascript');res.end(await readFile(new URL('src/hotel-grand-arrival-1f.mjs',root)));}
  else if(/^\/three\/[a-zA-Z0-9._/-]+\.js$/.test(req.url)&&!req.url.includes('..')){res.setHeader('content-type','text/javascript');res.end(await readFile(new URL('node_modules'+req.url,root)));}
  else{res.statusCode=404;res.end();}
 }catch(e){res.statusCode=500;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 const browser=await chromium.launch({executablePath:await cr.executablePath(),args:cr.args,headless:true});
 try{
  for(const mobile of (process.argv.includes('--mobile')?[true]:[false])){
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:780},hasTouch:mobile,isMobile:mobile});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));try{
    await page.goto('http://127.0.0.1:'+server.address().port);
    await page.waitForFunction(()=>window.__grand?.status().calls>0);
    const shot=async(name,p,t)=>{const jpeg=await page.evaluate(([p,t])=>window.__grand.camera(p,t),[p,t]);assert(jpeg.startsWith('data:image/jpeg;base64,'));if(process.env.PALAIS_GRAND_ARTIFACTS)await writeFile(process.env.PALAIS_GRAND_ARTIFACTS+'/'+name+(mobile?'-mobile':'')+'.jpg',Buffer.from(jpeg.split(',')[1],'base64'));};
    await shot('grand-context',[-50,18,43],[-22,12,6]);
    await shot('grand-approach',[-33.75,1.64,32],[-33.75,5.1,18]);
    await shot('side-approach',[-25,1.64,-27],[-25,1.92,-13]);
    const button=page.locator('#grand-candidate');
    if(mobile)await button.tap();else await button.click();
    const start=await page.evaluate(()=>window.__grand.status());assert(start.active&&start.pos[2]>22);
    if(mobile){
     const f=page.locator('#walkForward'),b=await f.boundingBox(),cdp=await page.context().newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
     try{await page.waitForFunction(()=>window.__grand.status().pos[2]<17.95,{},{timeout:35000});}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
     await page.locator('#exitWalk5F').tap();
    }else{
     await page.keyboard.down('w');
     try{await page.waitForFunction(()=>window.__grand.status().pos[2]<17.95,{},{timeout:35000});}finally{await page.keyboard.up('w');}
     await page.keyboard.press('Escape');
    }
    assert(!(await page.evaluate(()=>window.__grand.status())).active);
    assert.deepEqual(errors,[]);console.log(mobile?'mobile':'desktop','rendered, walked from outside through grand door, exited');
   }finally{await page.close();}
  }
 }finally{await browser.close();}
}finally{await new Promise(r=>server.close(r));}
