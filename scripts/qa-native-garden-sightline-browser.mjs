import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import chromium from '@sparticuz/chromium';
const sha='6731309365bb8584d41f6845f627c2b687dcbf8e';
const cache=await mkdtemp(join(tmpdir(),'palais-plan-browser-'));
const out=process.env.PALAIS_SIGHT_FRAMES;
if(out)await mkdir(out,{recursive:true});
const bytes=process.env.PALAIS_WORKER_FILE?await readFile(process.env.PALAIS_WORKER_FILE):execFileSync('git',['show',sha+':worker.js'],{cwd:new URL('../',import.meta.url),maxBuffer:600000});
const {default:worker}=await import('data:text/javascript;base64,'+bytes.toString('base64'));
const baseline=await worker.fetch(new Request('https://palais-audit.test')).text();
const marker='const keys=new Set();';
assert(baseline.includes(marker));
const html=baseline.replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/three/').replace(marker,`
window.__auditPlan={
 state:()=>({call:r.info.render.calls,cam:cam.position.toArray(),target:orbit.target.toArray(),entry:walking5F?.launch?.id??null,preset:!!document.getElementById('basinStillLook')}),
 capture:(p,t)=>{if(p&&t)view(p,t);r.render(scene,cam);return r.domElement.toDataURL('image/jpeg',.92);}
};
const keys=new Set();`);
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
  assert(data?.startsWith('data:image/jpeg;base64,'));
  if(out)await writeFile(join(out,id+'.jpg'),Buffer.from(data.split(',')[1],'base64'));
 };
 const fly=async (key,type)=>cdp('Input.dispatchKeyEvent',{type,key,code:key==='w'?'KeyW':'Escape',windowsVirtualKeyCode:key==='w'?87:27,nativeVirtualKeyCode:key==='w'?87:27});
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Emulation.setDeviceMetricsOverride',{width:900,height:660,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:origin});

 await waitFor(q=>q?.call>0);
 await click('stairs');
 const old=await state();assert.equal(old.entry,null);await frame('actual-stair-button');
 await click('inside');await frame('actual-terrace-button');
 const isCandidate=(await state()).preset;
 const eye=[8.85,21.6301,-7.33],target=[-20.805,19.538,-11.87];
 if(isCandidate){
  await click('basinStillLook');
  const view=await state();
  assert(Math.hypot(...view.cam.map((v,i)=>v-eye[i]))<.005);
  assert(Math.hypot(...view.target.map((v,i)=>v-target[i]))<.005);assert.equal(view.entry,null);
  await frame('actual-basin-preset');
 }else{
  await frame('survey-upper-north-landing',eye,target);
 }
 if(process.env.PALAIS_REVERSE_POSE){
  const [p,t]=JSON.parse(process.env.PALAIS_REVERSE_POSE);await frame('survey-reciprocal-fountain-side',p,t);
 }
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({base:sha,candidateInput:!!process.env.PALAIS_WORKER_FILE,old:old.cam,oldAim:old.target,observed:await state(),frames:out??false},null,2));
}finally{
 socket?.close();chrome.kill();await new Promise(ok=>server.close(ok));
 await rm(cache,{recursive:true,force:true}).catch(()=>{});
}
