import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import chromium from '@sparticuz/chromium';
const sha='33ac7883cab28fcd725dcfdff3b64fccfe1c909a';
const cache=await mkdtemp(join(tmpdir(),'palais-plan-browser-'));
const out=process.env.PALAIS_PLAN_BASELINE_DIR;
if(out)await mkdir(out,{recursive:true});
const bytes=execFileSync('git',['show',sha+':worker.js'],{cwd:new URL('../',import.meta.url),maxBuffer:600000});
const {default:worker}=await import('data:text/javascript;base64,'+bytes.toString('base64'));
const baseline=await worker.fetch(new Request('https://palais-audit.test')).text();
const marker='installHotelArrival1F();installRetailArrival1F();const clock=';
assert(baseline.includes(marker));
const html=baseline.replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/three/').replace(marker,`installHotelArrival1F();installRetailArrival1F();
window.__auditPlan={
 state:()=>({call:r.info.render.calls,legacy:legacy.filter(o=>o.visible).length,skeleton:skeleton.visible,y:cam.position.y,cam:cam.position.toArray(),mode:layoutMode,selected:sel.value,info:document.getElementById('floorInfo').textContent,entry:walking5F?.launch?.id??null,avatar:walking5F?.pos??null}),
 capture:(p,t)=>{if(p&&t)view(p,t);r.render(scene,cam);return r.domElement.toDataURL('image/jpeg',.92);}
};
const clock=`);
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
 await waitFor(q=>q?.call>0&&q.legacy>0);
 await click('outside');
 for(const [name,p,t] of [
  ['exterior-front',[-57,47,76],[-4,25,-6]],['exterior-rear',[6,30,-95],[-4,18,-14]],
  ['exterior-top',[-4,120,-3.99],[-4,0,-4]],['exterior-oblique',[73,47,62],[-4,23,-6]],
 ])await frame(name,p,t);
 await click('structure');
 const initialPlan=await waitFor(s=>s?.skeleton&&s.legacy===0);
 for(const id of ['1F','2F','3F','5F','9F','11F']){
  await evalJS(`(()=>{const s=document.getElementById('floorSelect');s.value='${id}';s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  const p=await waitFor(q=>q?.selected===id&&q.skeleton&&q.legacy===0);assert(p.info.includes(id));
  await frame('structure-'+id);
 }
 await click('cut3D');await waitFor(s=>s?.mode==='3d'&&s.skeleton);await frame('structure-3d');
 await click('section');await waitFor(s=>s?.mode==='section'&&s.skeleton);await frame('structure-section');
 await click('outside');await waitFor(s=>!s?.skeleton&&s?.legacy>0);
 const findings=[];
 for(const id of ['walkHotelGrand1F','walkHotelArrival1F','walkRetailArrival1F']){
  await click(id);const start=await waitFor(s=>s?.entry===id&&s.avatar);
  await frame('spawn-'+id);
  await fly('w','keyDown');
  let end;
  try{end=await waitFor(s=>s?.entry===id&&Math.hypot(s.avatar.x-start.avatar.x,s.avatar.z-start.avatar.z)>.12);}
  finally{await fly('w','keyUp');}
  await fly('Escape','keyDown');await fly('Escape','keyUp');
  await waitFor(s=>s?.entry===null&&!s.skeleton&&s.legacy>0);
  findings.push({id,start:[start.avatar.x,start.avatar.z],advance:Math.hypot(end.avatar.x-start.avatar.x,end.avatar.z-start.avatar.z)});
 }
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({sha,initialPlan:{y:initialPlan.y,mode:initialPlan.mode},findings,frames:out??false},null,2));
}finally{
 socket?.close();chrome.kill();await new Promise(ok=>server.close(ok));
 await rm(cache,{recursive:true,force:true}).catch(()=>{});
}
