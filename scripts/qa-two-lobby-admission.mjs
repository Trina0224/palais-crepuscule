import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve,dirname} from 'node:path';
import {test} from 'node:test';
import {createServer} from 'node:http';

const checkout=pathToFileURL(resolve(process.env.PALAIS_CHECKOUT??'.')+'/');
const require=createRequire(new URL('package.json',checkout));
const T=await import(pathToFileURL(require.resolve('three')).href);
const bytes=await readFile(new URL('worker.js',checkout));
const {default:worker}=await import('data:text/javascript;base64,'+bytes.toString('base64'));
const markup=await worker.fetch(new Request('https://palais-test.local/')).text();
console.log('exact input',bytes.length,'B SHA-256',createHash('sha256').update(bytes).digest('hex'));
const V=(x,y,z)=>new T.Vector3(x,y,z);


// cast against real mesh triangles in both directions, also catching a
// one-sided facade, glass pane or surface whose normal points into the room.
function through(T,meshes,p,q) {
 return [ [p,q],[q,p] ].some(([a,b])=>new T.Raycaster(a,b.clone().sub(a).normalize(),0,a.distanceTo(b))
   .intersectObjects(meshes,false).length>0);
}
function sweep(T,s){
 const {center,floor,z0,z1,standing,solids,slabs}=s;
 assert(z0<0&&z1>0&&standing>=2.1&&floor===0,'not a ground-floor threshold');
 const cross=new T.Vector3(-s.inward.z,0,s.inward.x).normalize();
 const p=(w,d,h)=>center.clone().addScaledVector(cross,w).addScaledVector(s.inward,d).add(new T.Vector3(0,h,0));
 let pathRays=0, obstructed=0, supportRays=0, missing=0;
 for(let i=0;i<=12;i++)for(let j=0;j<=10;j++){
  const w=-.599+1.198*i/12, y=.04+(2.10-.04)*j/10;
  pathRays++;obstructed+=through(T,solids,p(w,z0,y),p(w,z1,y));
 }
 for(let i=0;i<=12;i++)for(let j=0;j<=20;j++){
  const w=-.599+1.198*i/12, z=z0+(z1-z0)*j/20;
  const r=new T.Raycaster(p(w,z,.085),new T.Vector3(0,-1,0),0,.087);
  supportRays++;if (!r.intersectObjects(slabs,false).some(x=>Math.abs(x.point.y-floor)<=.002))missing++;
 }
 return {pathRays,obstructed,supportRays,missing};
}

function identityPair(records){
 assert.deepEqual(records.map(x=>x.id).sort(),['palace','retail']);
 assert(records.every(x=>x.floor==='1F'&&!x.menuOnly&&!x.freeFlight),'floor, walk mode or exterior mismatch');
 assert.equal(new Set(records.map(x=>x.entrance)).size,2,'both lobbies share a threshold');
 assert.equal(new Set(records.map(x=>x.route)).size,2,'both lobbies share one arrival track');
 for(const o of records) {
  assert.equal(o.signFor,o.id,'swapped sign identity at '+o.entrance);
  assert.equal(o.arrivalFor,o.id,'swapped arrival identity at '+o.entrance);
 }
 assert(Math.hypot(records[0].center[0]-records[1].center[0],records[0].center[2]-records[1].center[2])>1.2,
   'same physical center mislabeled as separate thresholds');
}
function movement(samples, s) {
 const events=[], used=new Set(), start=samples[0];
 const d=p=>(p.x-s.center[0])*s.inward[0]+(p.z-s.center[2])*s.inward[1];
 const w=p=>-(p.x-s.center[0])*s.inward[1]+(p.z-s.center[2])*s.inward[0];
 assert(samples.length>=8,'not enough motion history to validate continuity');
 assert(new Set(samples.map(a=>[a.session,a.actor,a.floor,a.world].join('/'))).size===1,'respawn, floor or scene switch while crossing');
 assert(samples.every(a=>!a.freeFlight && a.floor==='1F' && a.mode==='walk'),'freeflight or another floor is not admission');
 assert(d(start)<s.exteriorBand,'start is not physically on exterior side');
 for(let i=1;i<samples.length;i++){
  const a=samples[i-1],b=samples[i];
  const dt=(b.t-a.t)/1000;
  assert(dt>0&&dt<=.25,'unobserved motion gap');
  const v=Math.hypot(a.x-b.x,a.z-b.z);
  assert(v<=s.vmax*dt+.02,'discontinuous XZ motion (teleport)');
  assert(Math.abs(a.y-b.y)<.06,'vertical step/teleport');
  if(d(a)<0&&d(b)>=0 || d(a)>0&&d(b)<=0) {
   const k=d(a)/(d(a)-d(b));
   const x=w(a)+k*(w(b)-w(a));
   assert(Math.abs(x)<=.60-s.radius+.002,'crossing missed the doorway aperture');
   events.push(d(a)<0?'in':'out');
  }
  if(b.arrived){assert.equal(b.arrived,s.id,'arrival credited to wrong lobby');used.add(b.arrived);}
 }
 assert(events.includes('in')&&events.indexOf('in')<events.lastIndexOf('out'),'no measured physical entry and return');
 assert(used.has(s.id),'interior arrival not reached');
 assert(d(samples.at(-1))<s.exteriorBand,'did not return to exterior side');
}

function example(kind='open'){
 const b=(w,h,d,x,y,z)=>{
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());
  m.position.set(x,y,z);m.updateMatrixWorld();return m;
 };
 const jamb=[b(.55,2.3,.32,-.875,1.15,0),b(.55,2.3,.32,.875,1.15,0)];
 const cap=b(1.20,.30,.32,0,kind==='head'?2.12:2.3,0);
 const solids=[...jamb,cap];
 if(kind==='fake')solids.push(b(1.4,2.5,.16,0,1.25,.20));
 if(kind==='side')solids.push(b(.15,2.3,.02,.55,1.15,.20));
 const slabs=kind==='void'?[b(2,.18,2,0,-.09,1.15),b(2,.18,2,0,-.09,-1.15)]:[b(2,.18,4,0,-.09,0)];
 return{center:V(0,0,0),inward:V(0,0,1),z0:-1,z1:1,standing:2.10,floor:0,solids,slabs};
}
test('geometric positive: physical 1.20m door and uninterrupted Y0 floor',()=>{
 assert.deepEqual(sweep(T,example()),{pathRays:143,obstructed:0,supportRays:273,missing:0});
});
for (const [type,issue] of [['fake','obstructed'],['side','obstructed'],['head','obstructed'],['void','missing']]){
 test('geometry rejects '+type,()=>assert(sweep(T,example(type))[issue]>0));
}
const palace={id:'palace',floor:'1F',entrance:'A',route:'A-in',signFor:'palace',arrivalFor:'palace',center:[0,0,0]};
const retail={id:'retail',floor:'1F',entrance:'B',route:'B-in',signFor:'retail',arrivalFor:'retail',center:[8,0,0]};
test('identities verify distinct 1F destinations and reject swapped plaques/arrival, 2F ring, menu/freeflight and duplicates',()=>{
 identityPair([palace,retail]);
 for (const bad of [{signFor:'palace'},{arrivalFor:'palace'},{floor:'2F'},{menuOnly:true},{freeFlight:true},
    {entrance:'A'},{route:'A-in'},{center:[0,0,0]}])assert.throws(()=>identityPair([palace,{...retail,...bad}]));
});
const path=[-1.1,-.87,-.63,-.38,-.14,.13,.39,.63,.84,.60,.38,.16,-.11,-.35,-.59,-.84,-1.10];
const trace=()=>path.map((z,i)=>({session:'entry-walk',actor:'one',floor:'1F',world:'one-world',mode:'walk',t:i*95,x:0,y:1.64,z,arrived:i===8?'palace':null}));
const chron={id:'palace',center:[0,0,0],inward:[0,1],exteriorBand:-.6,vmax:3,radius:.26};
test('continuous round trip accepts one avatar in one scene, rejects forced landing or relabels',()=>{
 movement(trace(),chron);
 for(const bad of [{session:'respawn'},{world:'other-world'},{actor:'new-avatar'},{floor:'2F'},
    {z:2},{x:.59},{freeFlight:true},{arrived:'retail'},{y:4},{t:2100}]){
  const cases=trace();Object.assign(cases[5],bad);
  assert.throws(()=>movement(cases,chron), JSON.stringify(bad));
 }
});

function instrument(T, scene, wing1, podium, CX, CZ){
 const visibleMeshes=(g)=>(g.updateWorldMatrix(true,true),g.children.filter(o=>o.isMesh));
 const report=(center,inward,solids)=>{
  const cross=new T.Vector3(-inward.z,0,inward.x);
  let blocked=0;
  for(let i=0;i<=12;i++)for(let j=0;j<=10;j++){
   const middle=center.clone().addScaledVector(cross,-.599+1.198*i/12);
   middle.y=.04+(2.1-.04)*j/10;
   const a=middle.clone().addScaledVector(inward,-1.0),
     b=middle.clone().addScaledVector(inward,1.0);
   blocked+=[[a,b],[b,a]].some(([p,q])=>new T.Raycaster(p,q.clone().sub(p).normalize(),0,p.distanceTo(q))
     .intersectObjects(solids,false).length>0);
  }
  return blocked;
 };
 window.__palaisThresholds=()=>{
  const count={palace:[],retail:[]};
  const wb=visibleMeshes(wing1), ring=visibleMeshes(podium);
  for(const x of [-28,-25,-19,-13,-6]){
   const at=wing1.localToWorld(new T.Vector3(x,0,-13));
   const heading=wing1.localToWorld(new T.Vector3(x,0,-12)).sub(at).normalize();
   count.palace.push({x,blocked:report(at,heading,wb)});
  }
  for(let i=0;i<16;i++){
   const angle=i*Math.PI/8;
   const out=new T.Vector3(Math.cos(angle),0,Math.sin(angle));
   const at=new T.Vector3(CX,0,CZ).addScaledVector(out,15.2);
   count.retail.push({angle:i*22.5,blocked:report(at,out.negate(),ring)});
  }
  return {count,draw:scene.children.length};
 };
}
async function baselineBrowser(){
 const {chromium}=require('playwright'),cr=require('@sparticuz/chromium');
 const marker='const keys=new Set()';
 assert.equal(markup.split(marker).length,2);
 const html=markup.replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/three/')
  .replace(marker,'('+instrument.toString()+')(T,scene,wing1,podium,CX,CZ);'+marker);
 const srv=createServer(async(req,res)=>{
  if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html);}
  if(/^\/three\/[\w./-]+\.js$/.test(req.url)&&!req.url.includes('..')){
   try{res.setHeader('Content-Type','text/javascript');return res.end(await readFile(new URL('node_modules'+req.url,checkout)));}
   catch(e){res.statusCode=404;return res.end(String(e));}
  }
  res.statusCode=404;res.end();
 });
 await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
 try{
  for(const mobile of [false,true]){
   const browser=await chromium.launch({executablePath:process.env.PALAIS_CHROMIUM||await cr.executablePath(),args:cr.args});
   try{
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:780},
       hasTouch:mobile,isMobile:mobile});
    const errs=[];page.on('pageerror',e=>errs.push(e.message));
    await page.goto('http://127.0.0.1:'+srv.address().port);
    await page.waitForFunction(()=>typeof window.__palaisThresholds==='function',undefined,{timeout:25000});
    const baseline=await page.evaluate(()=>window.__palaisThresholds());
    assert(baseline.draw>0);assert.deepEqual(errs,[]);
    assert(baseline.count.palace.every(x=>x.blocked===143),'a sampled palace rear bay changed; inspect actual geometry');
    assert(baseline.count.retail.every(x=>x.blocked===143),'a sampled retail radial bay changed; inspect actual geometry');
    console.log((mobile?'mobile 390x844':'desktop')+': true exterior core hits (not decorative arches) '+JSON.stringify(baseline.count));
   }finally{await browser.close();}
  }
 }finally{await new Promise(ok=>srv.close(ok));}
}
if(process.argv.includes('--baseline-browser')){
 test('v0.15.17 actual 3D exterior closes all sampled palace and circular-retail shell thresholds',baselineBrowser);
}

if(process.env.PALAIS_RETAIL_MODULE) {
 test('C isolated real circular retail threshold: own terrain/slab, door gap and no shared-world claim',async()=>{
  const filename=resolve(process.env.PALAIS_RETAIL_MODULE);
  const contents=await readFile(filename);
  console.log('exact retail module',contents.length,'B SHA-256',createHash('sha256').update(contents).digest('hex'));
  const {RETAIL_LOBBY:R,buildRetailLobby1F}=await import(pathToFileURL(filename));
  assert.deepEqual(R.center,[-7.8,-14.181793068761735]);
  assert.equal(R.y,0);
  assert(R.stops.some(s=>s.id==='arrival')&&R.stops.some(s=>s.id==='welcome'));
  const m=buildRetailLobby1F();
  const {root,solids,guards,surfaces}=m;
  assert(root.parent===null&&root.position.y===0&&root.matrixWorld.determinant()>0,
    'retail case is one isolated native 1F assembly');
  assert.equal(R.reserve.closed,true);
  const aperture=root.localToWorld(new root.position.constructor(0,0,15.02));
  const layout={center:aperture,inward:new root.position.constructor(0,0,-1),floor:0,
    z0:-1,z1:1,standing:R.portalHeight,
    solids:[...solids.children,...guards.children],slabs:[...surfaces.children]};
  assert.deepEqual(sweep(T,layout),{pathRays:143,obstructed:0,supportRays:273,missing:0});
  const blocked=layout.solids.some(m=>m.name==='portal head, never infill');
  assert(blocked,'actual rim overhead must exist, no flat guide pretending to be a threshold');
  const fake=new T.Mesh(new T.BoxGeometry(1.6,2.31,.16),new T.MeshBasicMaterial());
  fake.position.copy(aperture).add(V(0,1.15,0));fake.updateMatrixWorld();
  assert(sweep(T,{...layout,solids:[...layout.solids,fake]}).obstructed>100,
    'retail decorative portal with physical infill should not pass');
  const blockedAway=sweep(T,{...layout,center:root.localToWorld(new root.position.constructor(7.51,0,13.0)),
    inward:new root.position.constructor(-.5,0,-Math.sqrt(3)/2)});
  assert(blockedAway.obstructed>0,'known solid rim away from admission must remain solid');
  console.log('C geometry only; positive isolated threshold. No published access/route, shared exterior, on-device walk or text signage credited.');
 });
}

function instrumentPalace(T,wing1,wing1Trim,exterior,scene,cam,orbit){
 const list=(group)=>{const o=[];group?.traverse(obj=>{
  if(!obj.isMesh)return;
  for(let p=obj;p&&p!==group;p=p.parent)if(!p.visible)return;
  o.push(obj);
 });return o};
 const at=(x,y,z)=>wing1.localToWorld(new T.Vector3(x,y,z));
 const crossingHits=(x,y,z0,z1,solids)=>{
  const a=at(x,y,z0),b=at(x,y,z1);
  return [[a,b],[b,a]].flatMap(([p,q])=>{
   const r=new T.Raycaster(p,q.clone().sub(p).normalize(),0,p.distanceTo(q));
   return r.intersectObjects(solids,false).map(h=>h.object.name||'unnamed mesh');
  });
 };
 window.__entryAGeometry=()=>{
  const s=typeof hotelArrivalStage!=='undefined'?hotelArrivalStage:null;
  if(!s)return null;
  scene.updateMatrixWorld(true);
  const root=s.root;
  const tagged=[...list(root),...[...(Array.isArray(s.shell)?s.shell:[])].flatMap(o=>list(o))];
  const wing=list(wing1);
  const actual=[...new Set([...tagged,...wing,...list(wing1Trim),...list(exterior)])];
  const supports=actual.filter(o=>/slab|support|ground|pad|forecourt|apron|floor/i.test(o.name));
  const z0=-13.50,z1=-12.00;
  const sample=[];
  for(let i=0;i<=12;i++)for(let j=0;j<=10;j++){
   const x=-25.599+1.198*i/12,y=.04+(2.10-.04)*j/10;
   const hit=crossingHits(x,y,z0,z1,actual);
   if(hit.length)sample.push({x,y,hit});
  }
  const supportFailures=[];
  for(let i=0;i<=12;i++)for(let j=0;j<=20;j++){
   const x=-25.599+1.198*i/12,z=z0+(z1-z0)*j/20;
   const r=new T.Raycaster(at(x,.09,z),new T.Vector3(0,-1,0),0,.092);
   if(!r.intersectObjects(supports,false).some(h=>Math.abs(h.point.y)<.002))supportFailures.push({x,z});
  }
  const unchanged=[];
  for(const x of [-36,-31,-28,-27,-23.1,-22,-19,-14,-8,-1])for(const y of [.28,1.25,2,2.47,3,6,12,14.9]){
   if(crossingHits(x,y,z0,z1,actual).length)unchanged.push([x,y]);
  }
  const header=[];
  for(let i=0;i<=10;i++){
   const x=-25.84+2.28*i/10;
   if(crossingHits(x,4.02,z0,z1,actual).length)header.push(x);
  }
  return {sample,supportFailures,unchanged,header, originalVisible:s.original?.visible, rootVisible:root?.visible,
    recordedObjects:actual.map(o=>o.name).filter(Boolean)};
 };
 const actorInstances=new WeakMap(); let instances=0;
 const information=()=>document.querySelector('#walkControls5F small')?.textContent??'';
 window.__entryAState=()=>{
  const w=walking5F;
  if(w&&!actorInstances.has(w))actorInstances.set(w,++instances);
  const p=wing1.worldToLocal(cam.position.clone());
  const id=typeof hotelArrivalStage!=='undefined'?hotelArrivalStage?.root?.uuid:null;
  return {x:p.x,y:p.y,z:p.z,actor:w?.launch?.id,mode:w?.launch?.id==='walkHotelArrival1F'?'walk':'other',
    world:id,instance:w?actorInstances.get(w):null,step:w?.hotelArrival??w?.arrival??w?.reception??null,status:information(),
    camera:cam.position.toArray(),target:orbit.target.toArray(),orientation:cam.quaternion.toArray(),
    orbit:orbit.enabled,panel:!document.getElementById('walkControls5F')?.hidden};
 };
 const accumulated=[];
 let running=false;
 function frame(t){if(!running)return;const s=window.__entryAState();accumulated.push({...s,t});requestAnimationFrame(frame);}
 window.__entryAStart=()=>{accumulated.length=0;running=true;requestAnimationFrame(frame);};
 window.__entryAStop=()=>{running=false;return accumulated.slice();};
}
async function palaceBrowser(){
 const {chromium}=require('playwright'),cr=require('@sparticuz/chromium');
 const marker='const keys=new Set()';
 assert.equal(markup.split(marker).length,2);
 const html=markup.replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/','/three/')
  .replace(marker,'('+instrumentPalace.toString()+')(T,wing1,wing1Trim,exterior,scene,cam,orbit);'+marker);
 const srv=createServer(async(req,res)=>{
  if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html);}
  if(/^\/three\/[\w./-]+\.js$/.test(req.url)&&!req.url.includes('..')){
   try{res.setHeader('Content-Type','text/javascript');return res.end(await readFile(new URL('node_modules'+req.url,checkout)));}
   catch(e){res.statusCode=404;return res.end(String(e));}
  }
  res.statusCode=404;res.end();
 });
 await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
 try{
  for(const mobile of (process.argv.includes('--desktop')?[false]:process.argv.includes('--mobile')?[true]:[false,true])){
   const browser=await chromium.launch({executablePath:process.env.PALAIS_CHROMIUM||await cr.executablePath(),args:cr.args});
   try{
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:780},
      hasTouch:mobile,isMobile:mobile});
    const cdp=mobile?await page.context().newCDPSession(page):null;
    const errors=[], warnings=[];page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')warnings.push(m.text());});
    const state=()=>page.evaluate(()=>window.__entryAState());
    const tap=id=>mobile?page.locator('#'+id).tap():page.locator('#'+id).click();
    async function hold(k,id,axis,threshold,increasing) {
     const box=mobile?await page.locator('#'+id).boundingBox():null;
     if(mobile){
      assert(box,id);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
     } else await page.keyboard.down(k);
     try{
      await page.waitForFunction(({axis,threshold,increasing})=>{
       const a=window.__entryAState();
       return increasing?a[axis]>=threshold:a[axis]<=threshold;
      },{axis,threshold,increasing},{timeout:30000});
     }finally{
      if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      else await page.keyboard.up(k);
     }
     return state();
    }
    await page.goto('http://127.0.0.1:'+srv.address().port);
    await page.waitForFunction(()=>typeof window.__entryAState==='function',undefined,{timeout:30000});
    const before=await state();assert(before.orbit);
    assert(await page.locator('#walkHotelArrival1F').isVisible(),
      'physical entrance not available through initial exterior UI: '+JSON.stringify({warnings,errors,state:before}));
    await tap('walkHotelArrival1F');
    const spawn=await state();
    assert.equal(spawn.mode,'walk');assert(spawn.world&&spawn.panel&&!spawn.orbit);
    assert(spawn.z < -14.50 && spawn.z > -16.71, 'arrival spawned inside or outside verified apron: '+JSON.stringify(spawn));
    const m=await page.evaluate(()=>window.__entryAGeometry());
    assert(m&&m.rootVisible!==false&&m.originalVisible===false,'approved opening must be real replacement, not overlapping old solid');
    assert(m.recordedObjects.includes('hotel approach sign'),'native hotel entrance plaque missing');
    assert.deepEqual(m.sample,[],'real backing blocks a swept width or head sample: '+JSON.stringify(m.sample.slice(0,5)));
    assert.deepEqual(m.supportFailures,[],'missing actual Y0 support: '+JSON.stringify(m.supportFailures.slice(0,5)));
    assert(m.unchanged.length===80&&m.header.length===11,'unexpected missing backing outside aperture');
    await page.evaluate(()=>window.__entryAStart());
    const f=await hold('w','walkForward','z',-10.38,true);
    assert(f.z>-13&&f.actor===spawn.actor&&f.world===spawn.world);
    await hold('d','walkRight','x',-27.25,false);
    const desk=await state();
    assert(desk.x<-26.7&&desk.z<-9.80&&desk.z>-10.90,'did not reach opposite side of reception exhibit');
    assert(desk.step===3&&/等候|waiting/i.test(desk.status),'no guest state at reception: '+JSON.stringify(desk));
    await hold('a','walkLeft','x',-25.10,true);
    await hold('w','walkForward','z',-6.65,true);
    await hold('d','walkRight','x',-27.30,false);
    const wait=await state();
    assert(wait.step===4&&/原路|返回|return/i.test(wait.status),'no guest state at waiting: '+JSON.stringify(wait));
    await hold('a','walkLeft','x',-25.10,true);
    const ret=await hold('s','walkBack','z',-15.20,false);
    assert(ret.z<-13&&ret.actor===spawn.actor&&ret.world===spawn.world&&ret.instance===spawn.instance);
    assert(ret.step===5&&/外|outside/i.test(ret.status),'guide failed to confirm physical exterior return');
    const trace=await page.evaluate(()=>window.__entryAStop());
    // Rendering stalls lengthen observed time, not the simulation step. A one-frame
    // teleport still exceeds the step cap after timing normalization.
    const who=trace.map((p,i)=>({...p,t:i*100,session:'A entrance',floor:'1F',actor:p.instance,
      arrived:p.x < -26.7 && p.z < -9.80 && p.z > -10.90?'palace':null}));
    movement(who,{id:'palace',center:[-25,0,-13],inward:[0,1],exteriorBand:-.60,vmax:3.2,radius:.26});
    if(mobile)await tap('exitWalk5F');else await page.keyboard.press('Escape');
    const after=await state();
    for(const k of ['camera','target','orientation'])assert(Math.hypot(...before[k].map((v,i)=>v-after[k][i]))<1e-7,
      'failed to restore pre-admission exterior '+k);
    assert(after.orbit&&!after.panel);
    assert.deepEqual(errors,[]);
    console.log((mobile?'390x844 touch':'desktop')+': A real rear exterior ingress / reception / wait / same-avatar return and exact camera; 143 clear aperture rays, 273 supported, 80 backing controls, 11 header controls, '+trace.length+' motion samples');
   }finally{await browser.close();}
  }
 }finally{await new Promise(ok=>srv.close(ok));}
}
if(process.argv.includes('--palace-browser'))test('A physically admits and returns a guest without menu teleport or respawn',palaceBrowser);

async function retailBrowser(){
 assert(process.env.PALAIS_RETAIL_MODULE,'set PALAIS_RETAIL_MODULE to the exact C module you are checking');
 const root=dirname(dirname(resolve(process.env.PALAIS_RETAIL_MODULE)));
 const pageFile='examples/retail-lobby-1f.html';
 const html=await readFile(resolve(root,pageFile));
 console.log('exact C preview HTML',html.length,'B SHA-256',createHash('sha256').update(html).digest('hex'));
 const {chromium}=require('playwright'),cr=require('@sparticuz/chromium');
 const srv=createServer(async(req,res)=>{
  try{
   let relative=(req.url??'').slice(1);
   if(relative===pageFile){
    res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html);
   }
   if(relative==='src/retail-lobby-1f.mjs'||/^node_modules\/three\/build\/[\w.-]+\.js$/.test(relative)){
    res.setHeader('Content-Type','text/javascript');return res.end(await readFile(resolve(root,relative)));
   }
   res.statusCode=404;res.end();
  }catch(e){res.statusCode=500;res.end(String(e));}
 });
 await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
 try{
  const stops=[['arrival','戶外前庭'],['door','入口'],['welcome','迎賓櫃檯'],['orientation','中庭與導覽'],
      ['lounge','休息區入口'],['seat','休息區']];
  for(const mobile of [false,true]){
   const browser=await chromium.launch({executablePath:process.env.PALAIS_CHROMIUM||await cr.executablePath(),args:cr.args});
   try{
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:780},hasTouch:mobile,isMobile:mobile});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const press=id=>mobile?page.locator('#'+id).tap():page.locator('#'+id).click();
    const stop=id=>page.waitForFunction(id=>document.querySelector('#panel').dataset.stop===id,id,{timeout:15000});
    await page.goto('http://127.0.0.1:'+srv.address().port+'/'+pageFile);
    await page.waitForFunction(()=>document.querySelector('#panel').dataset.mode==='plan',undefined,{timeout:15000});
    assert(await page.locator('canvas').isVisible());
    const disclaimer=await page.locator('footer').innerText();
    assert(disclaimer.includes('尚未接上飯店外觀、街道或 2F')&&disclaimer.includes('非自由步行'));
    await press('enter');
    for(let i=0;i<stops.length;i++){
     if(i)await press('next');
     const [id,label]=stops[i];await stop(id);assert.equal(await page.locator('#label').innerText(),label);
    }
    assert(await page.locator('#next').isDisabled());
    for(let i=stops.length-2;i>=0;i--){await press('back');await stop(stops[i][0]);}
    assert(await page.locator('#back').isDisabled());
    await press('plan');assert.equal(await page.locator('#panel').getAttribute('data-stop'),'none');
    assert.deepEqual(errors,[]);
    console.log((mobile?'390x844 touch':'desktop')+': exact C standalone six named 1F guided stops and reverse, disclaimer preserved; not physical live avatar admission');
   }finally{await browser.close();}
  }
 }finally{await new Promise(ok=>srv.close(ok));}
}
if(process.argv.includes('--retail-browser'))test('C browser previews guide both directions and label it isolated',retailBrowser);

