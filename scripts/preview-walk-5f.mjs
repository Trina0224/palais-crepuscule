// Optional local browser smoke test: npm install --no-save playwright @sparticuz/chromium
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import cr from '@sparticuz/chromium';
const source = await readFile(new URL('../worker.js',import.meta.url));
const worker = (await import('data:text/javascript;base64,'+source.toString('base64'))).default;
const html=(await worker.fetch().text())
 .replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/three/')
 .replace('const keys=new Set()', 'window.__walkProbe=()=>({a:walking5F?.pos??null,cam:cam.position.toArray(),orbit:orbit.enabled,offset:!!cam.view?.enabled,draw:r.info.render.calls,structure:skeleton.visible,legacy:legacy.every(o=>o.visible),joined:!!joinedTrial?.visible,yaw:walking5F?.yaw,held:held5F.size});const keys=new Set()');
const server=createServer(async(req,res)=>{
 try{
  if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);}
  else if(/^\/three\/[a-zA-Z0-9._/-]+\.js$/.test(req.url)&&!req.url.includes('..')){res.setHeader('Content-Type','text/javascript');res.end(await readFile(new URL('../node_modules'+req.url,import.meta.url)));}
  else {res.statusCode=404;res.end();}
 }catch(e){res.statusCode=500;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
for(const mobile of (process.argv.includes('--mobile')?[true]:process.argv.includes('--desktop')?[false]:[false,true])){
 const browser=await chromium.launch({executablePath:await cr.executablePath(),args:cr.args,headless:true});
 try{
 const viewport=mobile?{width:390,height:844}:{width:1100,height:780};
 const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile});
 const cdp=mobile?await page.context().newCDPSession(page):null, errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const probe=()=>page.evaluate(()=>window.__walkProbe());
 const press=id=>mobile?page.locator('#'+id).tap():page.locator('#'+id).click();
 const touch=async(x,y)=>cdp.send('Input.dispatchTouchEvent',{type:x===null?'touchEnd':'touchStart',touchPoints:x===null?[]:[{x,y}]});
 const until=async(axis,op,target)=>page.waitForFunction(({axis,op,target})=>{
  const x=window.__walkProbe().a?.[axis];return typeof x==='number'&&(op==='above'?x>=target:x<=target);
 },{axis,op,target},{timeout:45000});
 async function move(key,id,axis,op,target){
  if(mobile){
   const b=await page.locator('#'+id).boundingBox(); assert(b);
   await touch(b.x+b.width/2,b.y+b.height/2);
   try{await until(axis,op,target);}finally{await touch(null);}
  }else{
   await page.keyboard.down(key);
   try{await until(axis,op,target);}finally{await page.keyboard.up(key);}
  }
 }
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForFunction(()=>window.__walkProbe?.().draw>0);
 await press('structure');assert(!await page.locator('#walk5F').isVisible());
 await page.selectOption('#floorSelect','5F');await press('joined5F');
 const before=await probe();assert(before.joined&&before.offset&&before.orbit);
 await press('walk5F');assert(await page.locator('#walkControls5F').isVisible());
 assert(!await page.locator('#structure').isVisible());assert(!((await probe()).orbit));
 const start=await probe();assert.equal(start.cam[1],21.62);
 await move('w','walkForward','z','above',2.62);
 assert(Math.abs((await probe()).a.z-2.75)<.4);
 // Facing south, screen-left is east toward the guest rooms.
 await move('a','walkLeft','x','above',16.7);
 assert((await probe()).a.x>16.7);
 await move('d','walkRight','x','below',12.36);
 await move('w','walkForward','z','above',12.12);
 assert(Math.abs((await probe()).a.z-12.25)<.4);
 await move('a','walkLeft','x','above',16.7);
 assert((await probe()).a.x>16.7);
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const stopped=await probe();
 assert.equal(stopped.held,0);
 if(mobile){
  await touch(200,400);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:248,y:405}]});await touch(null);
 }else{
  await page.mouse.move(500,410);await page.mouse.down();await page.mouse.move(550,430,{steps:4});await page.mouse.up();
  await page.setViewportSize({width:1050,height:750});
 }
 assert(Math.abs((await probe()).yaw)>.1);
 assert.deepEqual((await probe()).a,stopped.a);
 if(mobile){
  const b=await page.locator('#exitWalk5F').boundingBox(); assert(b);
  await touch(b.x+b.width/2,b.y+b.height/2);await touch(null);
 }else await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!window.__walkProbe().a,{},{timeout:3000}).catch(async e=>{console.log('exit state',await probe(),await page.locator('#exitWalk5F').boundingBox());throw e;});
 const after=await probe();
 assert(!after.a&&after.orbit&&after.offset&&after.joined);
 assert(Math.hypot(...after.cam.map((x,i)=>x-before.cam[i]))<.2);
 await page.selectOption('#floorSelect','6F');
 assert(!await page.locator('#walk5F').isVisible()&&(await probe()).structure);
 await press('outside');assert((await probe()).legacy);
 assert.deepEqual(errors,[]);
 console.log(mobile?'390×844 emulated touch: both rooms, drag, exit passed':'Desktop: both rooms, drag, resize, exit passed');
 }finally{await browser.close();}
}
}finally{await new Promise(r=>server.close(r));}
