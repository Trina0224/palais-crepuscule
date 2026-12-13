import fs from 'node:fs/promises';
import {createServer} from 'node:http';
import {spawn,execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import chromium from '@sparticuz/chromium';
const dir=new URL('../',import.meta.url);
const out=process.env.PALAIS_PREVIEW_DIR??'/tmp/palais-framing-a-views';
await fs.mkdir(out,{recursive:true});
const html = src => JSON.parse(src.slice(src.indexOf('Response(')+9,src.lastIndexOf(',{headers:')));
const pages={};
const commit='3edd76b1c94f2421efbf8de165fbccca0f8dcee4';
const baseline=process.env.PALAIS_BASELINE_WORKER?await fs.readFile(process.env.PALAIS_BASELINE_WORKER,'utf8'):
 execFileSync('git',['show',commit+':worker.js'],{cwd:dir,encoding:'utf8'});
const candidate=await fs.readFile(new URL('worker.js',dir),'utf8');
for(const [tag,source] of [['before',baseline],['after',candidate]]){
 pages[tag]=html(source).replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/three/')
  .replace('const clock=new T.Clock();',`window.__facadeReview={
    shot:(p,t)=>{orbit.enableDamping=false;view(p,t);r.render(scene,cam);return r.domElement.toDataURL('image/png');},
    info:()=>({walk:walking5F?.launch?.id??null,camera:cam.position.toArray(),target:orbit.target.toArray(),loading:r.info.render.calls,
     environment:typeof basinSetting==='undefined'?null:basinSetting.root.visible,far:cam.far,fov:cam.fov,
     max:orbit.maxDistance,aspect:cam.aspect,width:innerWidth,height:innerHeight,uiBottom:document.getElementById('ui').getBoundingClientRect().bottom,
     frame:typeof overviewPose==='undefined'?null:overviewPose?.frame??null}),
    paint:()=>r.render(scene,cam),
    bounds:()=>{
     const roots=[mainMass,podium,trim,podiumDetail,retailArrivalStage?.root,...nativeGardenStair];
     const V=new T.Vector3(),inside=[];let n=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;const seen=new Set();
     for(const root of roots)root?.traverseVisible(o=>{
      if(!o.isMesh||seen.has(o)||!o.geometry?.attributes?.position?.count)return;seen.add(o);
      const v=o.geometry.attributes.position,i=o.geometry.index,d=o.geometry.drawRange,N=i?.count??v.count;
      for(let m=d.start;m<Math.min(N,d.start+d.count);m++){
       V.fromBufferAttribute(v,i?i.getX(m):m).applyMatrix4(o.matrixWorld).project(cam);
       const x=innerWidth*(V.x+1)/2,y=innerHeight*(1-V.y)/2;
       minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);n++;
      }
     });
     return {minX,maxX,minY,maxY,n};
    }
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
const profile=await fs.mkdtemp('/tmp/palais-framing-chromium-');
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
 const cases=[['desktop',1100,760],['portrait',390,844],['smallportrait',320,680],['landscape',844,390]];
 const proof={};
 const info=()=>exec('window.__facadeReview.info()');
 const bounds=()=>exec('window.__facadeReview.bounds()');
 const capture=async name=>{
  await exec('window.__facadeReview.paint()');
  const cap=await c('Page.captureScreenshot',{format:'png',fromSurface:true});
  await fs.writeFile(out+'/'+name+'.png',Buffer.from(cap.data,'base64'));
 };
 const click=async selector=>{
  const e=await exec(`(()=>{const b=document.querySelector(${JSON.stringify(selector)});if(!b||b.hidden)throw Error('Hidden '+${JSON.stringify(selector)});const r=b.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  await c('Input.dispatchMouseEvent',{type:'mousePressed',...e,button:'left',buttons:1,clickCount:1});
  await c('Input.dispatchMouseEvent',{type:'mouseReleased',...e,button:'left',buttons:0,clickCount:1});
 };
 const samePose=(a,b)=>['camera','target'].every(k=>a[k].every((x,i)=>Math.abs(x-b[k][i])<1e-8));
 const visible=async()=>{
  const i=await info(),b=await bounds();
  assert.ok(b.n>250000);
  assert.ok(b.minX>=10&&b.maxX<=i.width-10,JSON.stringify({i,b}));
  assert.ok(b.minY>=i.uiBottom+9&&b.maxY<=i.height-12,JSON.stringify({i,b}));
  return {i,b};
 };
 const labels=process.env.PALAIS_PREVIEW_PROFILES?.split(',')??[];
 const toRun=labels.length?cases.filter(row=>labels.includes(row[0])):cases;
 for(const tag of process.env.PALAIS_PREVIEW_AFTER_ONLY?['after']:['before','after'])for(const [label,width,height] of toRun){
  await c('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<560});
  await c('Page.navigate',{url:base+'/'+tag});
  let ready;
  for(let i=0;i<65&&!ready;i++){
   await new Promise(r=>setTimeout(r,220));
   try{ready=await exec('window.__facadeReview?.info().loading>0');}catch{}
  }
  assert.ok(ready,'Three scene not ready '+tag+' '+JSON.stringify(errors));
  await capture(tag+'-'+label);
  proof[tag+'-'+label]=tag==='after'?await visible():{i:await info(),b:await bounds()};
  console.log(tag,label,JSON.stringify(proof[tag+'-'+label]));
  if(tag!=='after')continue;
  const initial=await info();
  await click('#inside');await click('#outside');
  const exterior=await info();
  assert.ok(samePose(initial,exterior));
  assert.equal(exterior.far,350);assert.equal(exterior.fov,58);
  if(label==='portrait'){
   for(const b of ['#walkHotelGrand1F','#walkHotelArrival1F','#walkRetailArrival1F']){
    await click(b);assert.equal((await info()).walk,b.slice(1));
    await c('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await c('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    assert.equal((await info()).walk,null);assert.ok(samePose(await info(),exterior));
   }
   await click('#basinStillLook');
   assert.ok((await info()).camera.every((x,i)=>Math.abs(x-[8.85,21.6301,-7.33][i])<1e-8));
   assert.equal((await info()).max,150);
   await click('#structure');assert.equal(await exec("document.getElementById('floorControls').hidden"),false);
   await click('#outside');assert.ok(samePose(await info(),exterior),JSON.stringify({afterPlan:await info(),exterior}));
   await c('Emulation.setDeviceMetricsOverride',{width:430,height:932,deviceScaleFactor:1,mobile:true});
   await new Promise(r=>setTimeout(r,260));
   assert.equal((await info()).width,430);await visible();
  }
  if(label==='desktop'){
   await c('Input.dispatchMouseEvent',{type:'mousePressed',x:550,y:490,button:'left',buttons:1,clickCount:1});
   await c('Input.dispatchMouseEvent',{type:'mouseMoved',x:638,y:534,button:'left',buttons:1});
   await c('Input.dispatchMouseEvent',{type:'mouseReleased',x:638,y:534,button:'left',buttons:0,clickCount:1});
   const orbited=await info();assert.ok(!samePose(orbited,exterior));
   await c('Emulation.setDeviceMetricsOverride',{width:970,height:700,deviceScaleFactor:1,mobile:false});
   await new Promise(r=>setTimeout(r,300));
   assert.ok(samePose(await info(),orbited),'manual orbit was overwritten on resize');
  }
 }
 await fs.writeFile(out+'/measured-framing.json',JSON.stringify(proof,null,2)+'\n');
 console.log({errors});
 assert.deepEqual(errors,[]);
}finally{client?.close();browser.kill('SIGTERM');await new Promise(r=>srv.close(r));}
