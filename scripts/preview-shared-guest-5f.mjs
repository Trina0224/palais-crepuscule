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
 .replace('const keys=new Set()', 'window.__walkProbe=()=>({a:walking5F?.pos??null,cam:cam.position.toArray(),orbit:orbit.enabled,offset:!!cam.view?.enabled,draw:r.info.render.calls,structure:skeleton.visible,legacy:legacy.every(o=>o.visible),joined:!!joinedTrial?.visible,yaw:walking5F?.yaw,held:held5F.size,launch:walking5F?.launch.id,bath:bathTrial?.visible?bathTrial.userData.room:null,stage:bathTrial?.uuid,destination:walking5F?.destination,markings:bathTrial?[...bathTrial.children.flatMap(x=>x.children)].filter(o=>o.userData.bathRole==="room to bath guide"&&o.visible).length:0});const keys=new Set()');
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
 await press('structure');assert(!await page.locator('#sharedGuest5F').isVisible());
 await page.selectOption('#floorSelect','5F');await press('sharedGuest5F');
 assert(await page.locator('#walkShared5F').isVisible());assert(!await page.locator('#walkBathC01').isVisible());
 const before=await probe();assert(before.bath==='shared'&&before.offset&&before.orbit&&before.markings===3);
 await press('structure');assert(!await page.locator('#floorControls').isVisible());await press('structure');
 assert((await probe()).cam.every((x,i)=>Math.abs(x-before.cam[i])<.2));
 await press('walkShared5F');const start=await probe();assert.equal(start.a.z,-7.45);assert.equal(start.a.x,12.15);assert.equal(start.destination,'C-01');assert.equal(start.stage,before.stage);assert.equal(start.markings,0);
 assert(await page.locator('#destC02').isVisible());
 await move('w','walkForward','z','above',3.01);assert(!await page.locator('#destC02').isVisible());
 await move('a','walkLeft','x','above',17.11);await move('w','walkForward','z','above',6.11);await move('d','walkRight','x','below',14.61);
 await move('w','walkForward','z','above',7.16);await move('a','walkLeft','x','above',15.23);await move('w','walkForward','z','above',8.90);
 assert.equal((await probe()).stage,before.stage);
 if(process.env.PALAIS_SHARED_ARTIFACTS)await page.screenshot({path:process.env.PALAIS_SHARED_ARTIFACTS+'/'+(mobile?'touch':'desktop')+'-shared-c01.png'});
 await move('s','walkBack','z','below',5.79);await move('a','walkLeft','x','above',17.11);await move('s','walkBack','z','below',2.50);
 await move('d','walkRight','x','below',11.88);await move('s','walkBack','z','below',-7.49);
 const home=await probe();assert(await page.locator('#destC02').isVisible());
 await press('destC02');const switched=await probe();assert.deepEqual(switched.a,home.a);assert.equal(switched.stage,home.stage);assert.equal(switched.destination,'C-02');
 await move('w','walkForward','z','above',12.52);assert(!await page.locator('#destC01').isVisible());
 await move('a','walkLeft','x','above',17.48);await move('w','walkForward','z','above',15.16);await move('d','walkRight','x','below',15.10);
 await move('w','walkForward','z','above',18.57);assert.equal((await probe()).stage,before.stage);
 if(process.env.PALAIS_SHARED_ARTIFACTS)await page.screenshot({path:process.env.PALAIS_SHARED_ARTIFACTS+'/'+(mobile?'touch':'desktop')+'-shared-c02.png'});
 await move('s','walkBack','z','below',14.64);await move('a','walkLeft','x','above',17.48);await move('s','walkBack','z','below',11.99);
 await move('d','walkRight','x','below',11.88);await move('s','walkBack','z','below',-7.49);
 assert(await page.locator('#destC01').isVisible());assert.equal((await probe()).destination,'C-02');
 if(mobile)await press('exitWalk5F');else {await page.setViewportSize({width:1050,height:750});await page.keyboard.press('Escape');}
 const after=await probe();assert(!after.a&&after.orbit&&after.offset&&after.bath==='shared'&&after.markings===3&&after.stage===before.stage);
 assert(Math.hypot(...after.cam.map((x,i)=>x-before.cam[i]))<.2);
 await press('bath5F');assert(!await page.locator('#walkShared5F').isVisible());
 for(const id of ['walkLobbyC01','walkBathC01']){await press(id);assert.equal((await probe()).launch,id);await press('exitWalk5F');assert(!await page.locator('#destC02').isVisible());}
 await press('bathC02');
 for(const id of ['walkLobbyC02','walkC02']){await press(id);assert.equal((await probe()).launch,id);await press('exitWalk5F');}
 await press('joined5F');await press('walk5F');assert.equal((await probe()).launch,'walk5F');await press('exitWalk5F');
 await page.selectOption('#floorSelect','6F');assert(!await page.locator('#sharedGuest5F').isVisible());
 await press('outside');assert((await probe()).legacy);
 assert.deepEqual(errors,[]);
 console.log(mobile?'390×844 Chromium touch: both baths, same lobby switch without exit or teleport, and five old starts passed':'Desktop keyboard: both room baths from the same lobby without exit or teleport; resize/return and five old starts passed');
 }finally{await browser.close();}
}
}finally{await new Promise(r=>server.close(r));}
