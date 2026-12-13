import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import chromium from '@sparticuz/chromium';
const sha='55abddc4a5039a3401629b56970f9a30d3db35ed';
const {createHash}=await import('node:crypto');
const cache=await mkdtemp(join(tmpdir(),'palais-plan-browser-'));
const out=process.env.PALAIS_VIEWS;
if(out)await mkdir(out,{recursive:true});
const bytes=process.env.PALAIS_WORKER_FILE?await readFile(process.env.PALAIS_WORKER_FILE):execFileSync('git',['show',sha+':worker.js'],{cwd:new URL('../',import.meta.url),maxBuffer:600000});
const {default:worker}=await import('data:text/javascript;base64,'+bytes.toString('base64'));
const baseline=await worker.fetch(new Request('https://palais-audit.test')).text();
const marker='const keys=new Set();';
assert(baseline.includes(marker));
const html=baseline.replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/three/').replace(marker,`
window.__auditPlan={
 state:()=>({call:r.info.render.calls,cam:cam.position.toArray(),target:orbit.target.toArray(),entry:walking5F?.launch?.id??null,avatar:walking5F?.pos??null,ambient:scene.background?.getHex?.(),light:scene.children.filter(o=>o.isLight).map(o=>({type:o.type,color:o.color.getHex(),intensity:o.intensity})),preset:!!document.getElementById('basinStillLook')}),
 capture:(p,t)=>{if(p&&t){orbit.maxDistance=250;orbit.enableDamping=false;view(p,t);}for(const l of streams)l.material.opacity=.65;r.render(scene,cam);return r.domElement.toDataURL('image/png');},
  frameMotion:()=>{if(walking5F)tickWalk5F(.03);}
};
const keys=new Set();`).replace('function tick(){requestAnimationFrame(tick);','function tick(){');
const server=createServer(async(req,res)=>{
 try{
  if(req.url==='/'){res.setHeader('content-type','text/html');res.end(html);}
  else if(/^\/three\/[a-zA-Z0-9._/-]+\.js$/.test(req.url)&&!req.url.includes('..')){
   res.setHeader('content-type','text/javascript');
   res.end(await readFile(new URL('../node_modules'+req.url,import.meta.url)));
  }else{res.statusCode=404;res.end();}
 }catch(e){res.statusCode=500;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const chr=process.env.CHROMIUM??await chromium.executablePath();
const args=chromium.args.filter(a=>!a.startsWith('--headless')&&!a.startsWith('--remote-debugging')&&!a.startsWith('--user-data'));
const chrome=spawn(chr,[...args,'--headless','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--window-size=900,720','--user-data-dir='+cache,'about:blank'],{stdio:['ignore','ignore','pipe']});
let startup='';chrome.stderr.on('data',b=>{startup+=b.toString();});
const ms=n=>new Promise(r=>setTimeout(r,n));
let socket;
try{
 let port='';
 for(let i=0;i<180&&!port;i++){
  try{port=(await readFile(join(cache,'DevToolsActivePort'),'utf8')).split('\n')[0];}catch{await ms(125);}
 }
 assert(port,'Chromium DevTools not available: '+startup.slice(-1400));
 const [tab]=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).filter(x=>x.type==='page');
 socket=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',fail,{once:true});});
 let nonce=0;const pending=new Map(),errors=[];
 socket.addEventListener('message',m=>{
  const j=JSON.parse(m.data);
  if(j.method==='Runtime.exceptionThrown')errors.push(j.params.exceptionDetails?.exception?.description||j.params.exceptionDetails?.text);
  if(pending.has(j.id)){
   const [res,rej,timer]=pending.get(j.id);pending.delete(j.id);clearTimeout(timer);
   j.error?rej(Error(JSON.stringify(j.error))):res(j.result);
  }
 });
 const cdp=(method,params={})=>new Promise((res,rej)=>{
  const id=++nonce,t=setTimeout(()=>{pending.delete(id);rej(Error('Timeout: '+method));},90000);
  pending.set(id,[res,rej,t]);socket.send(JSON.stringify({id,method,params}));
 });
 const evalJS=async code=>{
  const r=await cdp('Runtime.evaluate',{expression:code,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);
  return r.result.value;
 };
 const state=()=>evalJS('window.__auditPlan?.state()');
 const waitFor=async pred=>{for(let i=0;i<100;i++){const s=await state();if(pred(s))return s;await ms(150);}throw Error('No expected browser change');};
 const click=async id=>{
  const hit=await evalJS(`(()=>{const x=document.getElementById(${JSON.stringify(id)});if(!x||x.hidden||!x.getClientRects().length)return null;const b=x.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
  assert(hit,'Control not visible: '+id);
  for(const type of ['mousePressed','mouseReleased'])await cdp('Input.dispatchMouseEvent',{type,x:hit[0],y:hit[1],button:'left',clickCount:1});
 };
 const frame=async (id,p=null,t=null)=>{
  const data=await evalJS(`__auditPlan.capture(${JSON.stringify(p)},${JSON.stringify(t)})`);
  assert(data?.startsWith('data:image/png;base64,'));
  if(out)await writeFile(join(out,id+'.png'),Buffer.from(data.split(',')[1],'base64'));
 };
 const fly=async (key,type)=>cdp('Input.dispatchKeyEvent',{type,key,code:key==='w'?'KeyW':'Escape',windowsVirtualKeyCode:key==='w'?87:27,nativeVirtualKeyCode:key==='w'?87:27});
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Emulation.setDeviceMetricsOverride',{width:900,height:660,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:origin});


 await waitFor(q=>q?.call>0);
 const day=await state();
 assert(day.light.some(q=>q.intensity>0),'scene daytime source absent');
 await click('outside');
 const viewset=[
  ['front',[-60,52,79],[-5,24,-6]],
  ['back',[63,48,-84],[-3,25,-4]],
  ['overhead',[-5,121,-7.2],[-5,11,-6.7]],
  ['distant-three-quarter',[-112,69,118],[-5,24,-7]],
  ['opposite-three-quarter',[62,59,61],[-6,24,-8]]
 ];
 for(const [n,p,t] of viewset){await frame(n,p,t);console.log(n);}
 await click('outside');
 await click('basinStillLook');
 const vista=await state();
 assert(Math.hypot(...vista.cam.map((v,i)=>v-[8.85,21.6301,-7.33][i]))<.005);
 assert(Math.hypot(...vista.target.map((v,i)=>v-[-20.805,19.538,-11.87][i]))<.005);
 assert.equal(vista.entry,null);
 await frame('actual-terrace-vista');
 const arrivals=[];
 for(const id of ['walkHotelGrand1F','walkHotelArrival1F','walkRetailArrival1F']){
  await click('outside');
  await click(id);const before=await state();
  assert.equal(before.entry,id);assert(before.avatar);
  await frame('actual-'+id);
  await fly('w','keyDown');
  try{
   await evalJS('(()=>{for(let i=0;i<14;i++)__auditPlan.frameMotion();return true})()');
  }finally{await fly('w','keyUp');}
  const now=await state(),advance=Math.hypot(now.avatar.x-before.avatar.x,now.avatar.z-before.avatar.z);
  assert(advance>.025,id+' failed to move');
  await fly('Escape','keyDown');await fly('Escape','keyUp');assert.equal((await state()).entry,null);
  arrivals.push({id,advance});
 }
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({sha,workerSha256:createHash('sha256').update(bytes).digest('hex'),light:day.light,ambient:day.ambient,vista:viewset.length,arrivals,frames:out??false},null,2));
}finally{
 socket?.close();chrome.kill();await new Promise(ok=>server.close(ok));
 await rm(cache,{recursive:true,force:true}).catch(()=>{});
}
