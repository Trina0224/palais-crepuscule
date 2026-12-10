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
 .replace('const keys=new Set()', 'window.__walkProbe=()=>({a:walking5F?.pos??null,cam:cam.position.toArray(),orbit:orbit.enabled,offset:!!cam.view?.enabled,draw:r.info.render.calls,structure:skeleton.visible,legacy:legacy.every(o=>o.visible),joined:!!joinedTrial?.visible,yaw:walking5F?.yaw,held:held5F.size,launch:walking5F?.launch.id,bath:bathTrial?.visible?bathTrial.userData.room:null,markers:bathTrial?.children.filter(o=>o.userData.bathC02==="guest route"&&o.visible).length??0});const keys=new Set()');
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
 await press('structure');assert(!await page.locator('#walkC02').isVisible());
 await page.selectOption('#floorSelect','5F');await press('bath5F');assert(!await page.locator('#walkC02').isVisible());
 await press('bathC02');assert(await page.locator('#walkC02').isVisible());assert(!await page.locator('#walk5F').isVisible());
 const before=await probe();assert(before.bath==='5F-C-02'&&before.offset&&before.orbit&&before.markers===3);
 await press('structure');assert(!await page.locator('#floorControls').isVisible());assert.equal((await probe()).bath,before.bath);
 await press('structure');assert((await probe()).cam.every((x,i)=>Math.abs(x-before.cam[i])<.2));
 await press('walkC02');assert(await page.locator('#walkControls5F').isVisible());assert(!await page.locator('#structure').isVisible());
 const start=await probe();assert.equal(start.cam[1],21.62);assert.equal(start.launch,'walkC02');assert(!start.orbit&&!start.markers);
 await move('w','walkForward','x','above',17.11);
 await move('d','walkRight','z','above',14.81);
 await move('s','walkBack','x','below',15.49);
 await move('d','walkRight','z','above',16.78);
 const look=async(x,y,xx,yy)=>{
  if(mobile){await touch(x,y);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:xx,y:yy}]});await touch(null);}
  else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(xx,yy,{steps:3});await page.mouse.up();}
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 };
 const wet=(await probe()).a;await look(95,350,291,395);
 assert(Math.abs((await probe()).yaw)<.05);assert.deepEqual((await probe()).a,wet);
 if(process.env.PALAIS_C02_WALK_ARTIFACTS)await page.screenshot({path:process.env.PALAIS_C02_WALK_ARTIFACTS+'/'+(mobile?'touch':'desktop')+'-wet-room.png'});
 await look(291,395,95,350);
 assert(Math.abs((await probe()).yaw-Math.PI/2)<.05);
 await move('d','walkRight','z','above',17.79);
 await move('a','walkLeft','z','below',15.02);
 await move('w','walkForward','x','above',17.12);
 if(!mobile){
  await move('d','walkRight','z','above',18.23);
  await move('a','walkLeft','z','below',16.32);
  await move('w','walkForward','x','above',20.68);
  await move('d','walkRight','z','above',18.21);
  if(process.env.PALAIS_C02_WALK_ARTIFACTS)await page.screenshot({path:process.env.PALAIS_C02_WALK_ARTIFACTS+'/desk-east-bed.png'});
  await move('a','walkLeft','z','below',16.24);
  await move('s','walkBack','x','below',17.40);
 }
 await move('a','walkLeft','z','below',12.31);
 await move('s','walkBack','x','below',12.34);
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const stopped=await probe();assert.equal(stopped.held,0);assert(Math.abs(stopped.a.z-12.25)<.25);
 if(mobile){
  await touch(200,400);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:248,y:405}]});await touch(null);
 }else{
  await page.mouse.move(500,410);await page.mouse.down();await page.mouse.move(550,430,{steps:4});await page.mouse.up();
  await page.setViewportSize({width:1050,height:750});
 }
 assert(Math.abs((await probe()).yaw-stopped.yaw)>.1);assert.deepEqual((await probe()).a,stopped.a);
 if(mobile){
  const b=await page.locator('#exitWalk5F').boundingBox();assert(b);await touch(b.x+b.width/2,b.y+b.height/2);await touch(null);
 }else await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!window.__walkProbe().a,{},{timeout:3000});
 const after=await probe();assert(!after.a&&after.orbit&&after.offset&&after.bath===before.bath&&after.markers===3);
 assert(Math.hypot(...after.cam.map((x,i)=>x-before.cam[i]))<.2);
 await press('joined5F');assert(!await page.locator('#walkC02').isVisible());await press('walk5F');
 assert.equal((await probe()).launch,'walk5F');
 await move('w','walkForward','z','above',-5.9);
 if(mobile)await press('exitWalk5F');else await page.keyboard.press('Escape');
 await page.selectOption('#floorSelect','6F');assert(!await page.locator('#walk5F').isVisible()&&!await page.locator('#walkC02').isVisible());
 await press('outside');assert((await probe()).legacy);
 assert.deepEqual(errors,[]);
 console.log(mobile?'390×844 emulated touch: C-02 bathroom and back, drag/exit and old walk passed':'Desktop: C-02 bathroom, both bedside aisles and back, drag/resize/exit and old walk passed');
 }finally{await browser.close();}
}
}finally{await new Promise(r=>server.close(r));}
