// Run with the repository served over HTTP (see docs/RETAIL-RING-2F-CANDIDATE.md).
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';

const allowed=/^\/(examples\/retail-lobby-1f\.html|src\/retail-lobby-1f\.mjs|node_modules\/three\/build\/three(?:\.core|\.module)\.js)$/;
const server=createServer(async(req,res)=>{
  if(!allowed.test(req.url)){res.writeHead(404).end();return;}
  try{
    const body=await readFile(new URL('..'+req.url,import.meta.url));
    res.setHeader('Content-Type',req.url.endsWith('.html')?'text/html; charset=UTF-8':'text/javascript');
    res.end(body);
  }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/examples/retail-lobby-1f.html';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const dir=await mkdtemp(join(tmpdir(),'retail-cdp-'));
const p=spawn(process.env.CHROMIUM??'chromium',['--headless=new','--no-sandbox','--disable-dev-shm-usage',
 '--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore'});
let socket;
try{
 let port;
 for(let i=0;i<100&&!port;i++){
   try{port=+(await readFile(join(dir,'DevToolsActivePort'),'utf8')).split('\n')[0];}catch{await delay(50);}
 }
 assert(port,'Chromium did not start');
 const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 const pending=new Map(), errors=[];let id=0;
 socket.onmessage=e=>{
   const m=JSON.parse(e.data);
   if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);
   if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}
 };
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{
   const i=++id;
   pending.set(i,m=>m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result));
   socket.send(JSON.stringify({id:i,method,params}));
 });
 const evaljs=async expression=>{
   const m=await cdp('Runtime.evaluate',{expression,returnByValue:true});
   if(m.exceptionDetails)throw Error(m.exceptionDetails.exception?.description??m.exceptionDetails.text);
   return m.result.value;
 };
 await cdp('Runtime.enable');
 for(const mobile of [false,true]){
   const width=mobile?390:1100,height=mobile?844:780;
   await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
   await cdp('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:1});
   await cdp('Page.navigate',{url});
   const frame=()=>evaljs("document.querySelector('canvas')?.toDataURL()??null");
   let f;
   for(let i=0;i<120;i++){
     if(await evaljs("document.querySelector('#panel')?.dataset.mode==='plan'")){f=await frame();break;}
     await delay(50);
   }
   assert(f?.length>15000,JSON.stringify({error:'WebGL content missing',f:f?.length,errors}));
   assert(await evaljs('document.documentElement.scrollWidth<=window.innerWidth'),'horizontal overflow');
   async function press(selector){
     const [x,y]=await evaljs("(()=>{const b=document.querySelector("+JSON.stringify(selector)+").getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];})()");
     if(mobile){
       await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
       await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     }else{
       await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
       await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
     }
   }
   const stop=()=>evaljs("document.querySelector('#panel').dataset.stop");
   const waitFor=async expected=>{
     for(let i=0;i<50;i++){if(await stop()===expected)return;await delay(40);}
     assert.equal(await stop(),expected);
   };
   await press('#orbit');
   assert.equal(await evaljs("document.querySelector('#panel').dataset.mode"),'orbit');
   assert.notEqual(await frame(),f);
   await press('#enter');await waitFor('arrival'); const start=await frame();
   for(const p of ['door','welcome','orientation','lounge','seat']){
     await press('#next');await waitFor(p);
     assert.notEqual(await frame(),start);
   }
   assert(await evaljs("document.querySelector('#next').disabled"));
   for(const p of ['lounge','orientation','welcome','door','arrival']){
     await press('#back');await waitFor(p);
   }
   assert(await evaljs("document.querySelector('#back').disabled"));
   await press('#plan');
   assert.equal(await evaljs("document.querySelector('#panel').dataset.mode"),'plan');
   assert.equal(await frame(),f,'same deterministic plan after entire forward and reverse route');
   assert.deepEqual(errors,[]);
   console.log((mobile?'Chromium 390×844 touch':'Chromium 1100×780 mouse')+': WebGL plan, orbit, genuine portal tour to lounge, reverse and exact initial plan passed');
 }
}finally{
 socket?.close();const ended=new Promise(r=>p.once('close',r));p.kill();await Promise.race([ended,delay(1000)]);
 await rm(dir,{recursive:true,force:true});
 await new Promise(resolve=>server.close(resolve));
}
