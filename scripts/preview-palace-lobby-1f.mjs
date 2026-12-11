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
 .replace('const keys=new Set()', 'window.__palaceProbe=()=>({draw:r.info.render.calls,cam:cam.position.toArray(),target:orbit.target.toArray(),offset:!!cam.view?.enabled,trial:!!palaceLobbyTrial?.visible,stage:palaceLobbyTrial?.uuid,drawn:palaceLobbyTrial?.children.length??0,legacy:legacy.every(o=>o.visible),noneLegacy:legacy.every(o=>!o.visible),structure:skeleton.visible,walk:walking5F?.launch.id??null});const keys=new Set()');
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
 const probe=()=>page.evaluate(()=>window.__palaceProbe());
 const press=id=>mobile?page.locator('#'+id).tap():page.locator('#'+id).click();
 const frame=(axis,from,to)=>Math.hypot(...from[axis].map((v,i)=>v-to[axis][i]));
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForFunction(()=>window.__palaceProbe?.().draw>0);
 await press('structure');await page.selectOption('#floorSelect','1F');assert(await page.locator('#palaceLobby1F').isVisible());
 const initialPlan=await probe();
 await press('palaceLobby1F');const t=await probe();
 assert(t.trial&&t.noneLegacy&&!t.structure&&t.drawn>=18&&t.offset&&!t.walk,JSON.stringify({t,errors,info:await page.locator('#floorInfo').innerText()}));
 assert((await page.locator('#floorInfo').innerText()).includes('不連外觀、百貨或電梯'));
 assert(!await page.locator('#walkControls5F').isVisible());
 assert(await page.locator('#walkReception1F').isVisible());
 if(process.env.PALAIS_1F_ARTIFACTS)await page.screenshot({path:process.env.PALAIS_1F_ARTIFACTS+'/'+(mobile?'touch':'desktop')+'-1f-cutaway.png'});
 await press('structure');assert(!await page.locator('#floorControls').isVisible());await press('structure');
 const reopened=await probe();assert(reopened.trial&&reopened.stage===t.stage&&frame('cam',t,reopened)<1e-4);
 if(!mobile){await page.keyboard.down('w');await page.waitForTimeout(450);await page.keyboard.up('w');assert(frame('cam',await probe(),reopened)<1e-4);}
 const y=mobile?680:610,x=mobile?195:520;
 if(mobile){
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+12*i,y:y-3*i}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+120,y-28,{steps:8});await page.mouse.up();}
 assert(frame('cam',await probe(),reopened)>1.0);
 await press('palaceLobby1F');const restored=await probe();assert(!restored.trial&&restored.structure);
 assert(frame('cam',initialPlan,restored)<1e-7&&frame('target',initialPlan,restored)<1e-7,'planning camera or target changed after returning immediately from orbit');
 await press('cut3D');await press('palaceLobby1F');assert((await probe()).trial);
 await press('stack');assert(!await page.locator('#palaceLobby1F').isVisible()&&!(await probe()).trial);
 await press('cutPlan');await page.selectOption('#floorSelect','2F');assert(!await page.locator('#palaceLobby1F').isVisible());
 await page.selectOption('#floorSelect','3F');assert(!await page.locator('#palaceLobby1F').isVisible());
 await page.selectOption('#floorSelect','5F');await press('sharedGuest5F');await press('walkShared5F');assert.equal((await probe()).walk,'walkShared5F');
 await press('exitWalk5F');
 await press('bath5F');for(const id of ['walkLobbyC01','walkBathC01']){await press(id);assert.equal((await probe()).walk,id);await press('exitWalk5F');}
 await press('bathC02');for(const id of ['walkLobbyC02','walkC02']){await press(id);assert.equal((await probe()).walk,id);await press('exitWalk5F');}
 await press('joined5F');await press('walk5F');assert.equal((await probe()).walk,'walk5F');await press('exitWalk5F');
 await press('outside');assert((await probe()).legacy&&!(await probe()).trial);
 assert.deepEqual(errors,[]);
 console.log(mobile?'390×844 Chromium touch passed: 1F cutaway/orbit/reopen, six 5F starts, exterior':'Desktop Chromium passed: isolated 1F reception cutaway (walk not started in this smoke), 1–3F scoping, six 5F starts, exterior');
 }finally{await browser.close();}
}
}finally{await new Promise(r=>server.close(r));}
