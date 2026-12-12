import fs from 'node:fs/promises';
import {createServer} from 'node:http';
import {spawn,execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import chromium from '@sparticuz/chromium';
const dir=new URL('../',import.meta.url);
const out=process.env.PALAIS_PREVIEW_DIR??'/tmp/palais-facade-a-views';
await fs.mkdir(out,{recursive:true});
const html = src => JSON.parse(src.slice(src.indexOf('Response(')+9,src.lastIndexOf(',{headers:')));
const pages={};
const commit='33ac7883cab28fcd725dcfdff3b64fccfe1c909a';
const baseline=process.env.PALAIS_BASELINE_WORKER?await fs.readFile(process.env.PALAIS_BASELINE_WORKER,'utf8'):
 execFileSync('git',['show',commit+':worker.js'],{cwd:dir,encoding:'utf8'});
const candidate=await fs.readFile(new URL('worker.js',dir),'utf8');
for(const [tag,source] of [['before',baseline],['after',candidate]]){
 pages[tag]=html(source).replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/three/')
  .replace('const clock=new T.Clock();',`window.__facadeReview={
    shot:(p,t)=>{orbit.enableDamping=false;view(p,t);r.render(scene,cam);return r.domElement.toDataURL('image/png');},
    info:()=>({walk:walking5F?.launch?.id??null,camera:cam.position.toArray(),loading:r.info.render.calls}),
    paint:()=>r.render(scene,cam),
    counts:()=>typeof facadeStudy==='undefined'?null:facadeStudy.counts
  };const clock=new T.Clock();`)
  .replace('function tick(){requestAnimationFrame(tick);','function tick(){');
}
const srv=createServer(async(req,res)=>{
 try{
  const route=req.url?.split('?')[0]??'';
  if(route==='/before'||route==='/after'){res.setHeader('content-type','text/html; charset=utf-8');res.end(pages[route.slice(1)]);}
  else if(/^\/three\/[a-zA-Z0-9._/-]+\.js$/.test(route)&&!route.includes('..')){
   res.setHeader('content-type','text/javascript');res.end(await fs.readFile(new URL('node_modules'+route,dir)));
  }else{res.statusCode=404;res.end();}
 }catch(e){res.statusCode=500;res.end(e.message);}
});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+srv.address().port;
const profile=await fs.mkdtemp('/tmp/palais-facade-chromium-');
const executable=await chromium.executablePath();
const browser=spawn(executable,[...chromium.args.filter(v=>!v.startsWith('--remote-debugging')),
 '--remote-debugging-port=0','--user-data-dir='+profile,'--no-first-run','about:blank']);
browser.stderr.on('data',s=>{if(process.env.BROWSER_DEBUG)process.stderr.write(s);});
let client;
try{
 let port;
 for(let i=0;i<100&&!port;i++){
  try{port=(await fs.readFile(profile+'/DevToolsActivePort','utf8')).split('\n')[0];}catch{}
  if(!port)await new Promise(r=>setTimeout(r,250));
 }
 assert.ok(port,'Chromium DevTools endpoint did not start');
 const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 client=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{client.addEventListener('open',r,{once:true});client.addEventListener('error',j,{once:true});});
 let i=0;const pending=new Map(),errors=[];
 client.addEventListener('message',event=>{
  const m=JSON.parse(event.data);
  if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p[1](new Error(m.error.message)):p[0](m.result);}
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description??m.params.exceptionDetails?.text);
  if(m.method==='Log.entryAdded'&&m.params.entry.level==='error'&&!m.params.entry.text.includes('404'))errors.push(m.params.entry.text);
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value??a.description).join(' '));
 });
 const c=(method,params={})=>new Promise((r,j)=>{const id=++i;pending.set(id,[r,j]);client.send(JSON.stringify({id,method,params}));});
 const exec=async expression=>{
  const r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);
  return r.result.value;
 };
 await c('Runtime.enable');await c('Page.enable');await c('Log.enable');
 await c('Emulation.setDeviceMetricsOverride',{width:1100,height:760,deviceScaleFactor:1,mobile:false});
 const poses={
  front:[[-60,52,79],[-5,24,-6]],rear:[[63,48,-84],[-3,25,-4]],
  top:[[-5,121,-7.2],[-5,11,-6.7]],oblique:[[62,59,61],[-6,24,-8]],
  terrace:[[-13,24,9],[-5,17,-13]]
 };
 for(const tag of ['before','after']){
  await c('Page.navigate',{url:base+'/'+tag});
  let ready;
  for(let i=0;i<65&&!ready;i++){
   await new Promise(r=>setTimeout(r,250));
   try{ready=await exec('window.__facadeReview?.info().loading>0');}catch{}
  }
  assert.ok(ready,'Three scene not ready '+tag+' '+JSON.stringify(errors));
  for(const [label,[p,t]] of Object.entries(poses)){
   const image=await exec(`window.__facadeReview.shot(${JSON.stringify(p)},${JSON.stringify(t)})`);
   await fs.writeFile(out+'/'+tag+'-'+label+'.png',Buffer.from(image.split(',')[1],'base64'));
   console.log(tag,label);
  }
  if(tag==='after'){
   const hit=async selector=>{
    const b=await exec(`(()=>{const b=document.querySelector(${JSON.stringify(selector)});if(b.hidden)throw Error('Hidden '+b.id);const r=b.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    await c('Input.dispatchMouseEvent',{type:'mousePressed',...b,button:'left',buttons:1,clickCount:1});await c('Input.dispatchMouseEvent',{type:'mouseReleased',...b,button:'left',buttons:0,clickCount:1});
   };
   await hit('#outside');
   const camera=await exec('window.__facadeReview.info().camera');
   for(const b of ['#walkHotelGrand1F','#walkHotelArrival1F','#walkRetailArrival1F']){
    await hit(b);assert.equal(await exec('window.__facadeReview.info().walk'),b.slice(1));
    await c('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await c('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    assert.equal(await exec('window.__facadeReview.info().walk'),null);
    assert.deepEqual(await exec('window.__facadeReview.info().camera'),camera);
   }
   await hit('#structure');assert.equal(await exec("document.getElementById('floorControls').hidden"),false);
   await hit('#outside');
   console.log({counts:await exec('window.__facadeReview.counts()'),errors});
  }
 }
 assert.deepEqual(errors,[]);
}finally{client?.close();browser.kill('SIGTERM');await new Promise(r=>srv.close(r));}

