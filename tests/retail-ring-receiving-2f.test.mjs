import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
import {buildRetailReceiving2F} from '../src/retail-ring-receiving-2f.mjs';
const BASE='4c11a1d164d210780a556798847cf8776c2f992b';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',cwd:new URL('../',import.meta.url)});
const mod=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
const html=await (await mod(git('show',BASE+':worker.js'))).default.fetch().text();
const {buildRetailArrival1F,retailArrival1FSpec}=await mod(git('show',BASE+':src/retail-arrival-1f.mjs'));
const ringSrc=git('show','a5563c8cb9322c80b56dca5f035468d9fad5e538:src/retail-ring-2f.mjs').replace("from 'three'","from "+JSON.stringify(import.meta.resolve('three')));
const {buildRetailSpecimen,RETAIL}=await mod(ringSrc);
const code=html.slice(html.indexOf('const mat=(color,'),html.indexOf('function view(p,t)'));
const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
const doc={createElement(){return {getContext:()=>ctx};}};
const scene=new T.Scene();
const {podium,podiumDetail,wing1}=new Function('T','scene','document',code+'\nreturn {podium,podiumDetail,wing1};')(T,scene,doc);
scene.updateMatrixWorld(true);
const retail1=buildRetailArrival1F(T,scene,podium,podiumDetail,retailArrival1FSpec,doc);
const stage=buildRetailReceiving2F(T);scene.add(stage.root);
const prior=buildRetailSpecimen(),b=stage.bounds;
stage.root.updateWorldMatrix(true,true);prior.root.updateWorldMatrix(true,true);
const Y=b.level, center=b.center;
const wm=([x,z],y)=>new T.Vector3(center[0]+x,y,center[1]+z);
const meshInfo=list=>list.map(o=>{o.geometry.computeBoundingBox();return {o,m:o.matrixWorld.clone().invert(),a:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)};});
const nativeMeshes=[];scene.traverseVisible(o=>{if(o.isMesh&&o!==stage.floor&&o!==stage.bridge&&!stage.guards.children.includes(o))nativeMeshes.push(o);});
const native=meshInfo(nativeMeshes),support=meshInfo([stage.floor,stage.bridge]),guards=meshInfo(stage.guards.children), originalGuard=meshInfo(prior.guards.children);
const raycaster=new T.Raycaster();
const cast=(aa,bb,targets)=>{
 const d=bb.clone().sub(aa);
 raycaster.set(aa,d.clone().normalize());raycaster.far=d.length();
 const a=new T.Box3().setFromPoints([aa,bb]).expandByScalar(.000001);
 return raycaster.intersectObjects(targets.filter(x=>a.intersectsBox(x.a)).map(x=>x.o),false);
};
const solid=(p,y,list)=>{
 const w=wm(p,y);
 return list.filter(o=>o.o.geometry.type==='BoxGeometry'&&o.a.containsPoint(w)&&
   o.o.geometry.boundingBox.containsPoint(w.clone().applyMatrix4(o.m)));
};
const down=(p,t=support)=>cast(wm(p,Y+.08),wm(p,Y-.08),t);
const clear=(p,targets)=>[
 ...cast(wm(p,Y+.015),wm(p,Y+2.10),targets),
 ...[.025,.33,1.02,1.67,2.09].flatMap(q=>solid(p,Y+q,targets))];
const findMeshes=r=>new Set(r.map(h=>h.object??h.o));
const nominal=(r,k)=>[r*Math.cos(k*2*Math.PI/b.divisions),r*Math.sin(k*2*Math.PI/b.divisions)];
test('matches prior 2F datum and genuinely empty midpoint before adding old native-safe sector',()=>{
 assert.deepEqual(center,RETAIL.center);assert.equal(Y,RETAIL.y);assert.equal(b.inner,RETAIL.atrium);assert.equal(b.referenceOuter,RETAIL.outer);assert.ok(b.outer<=b.referenceOuter);
 assert.equal(wing1.rotation.y,-Math.PI/6);
 assert(!down(b.pos(-4,b.V),native).length,'an apparently empty previous floor must not be called supported');
 assert(!down(b.pos(-4,b.V),meshInfo([stage.floor])).length);
 assert(down(b.pos(-4,b.V),meshInfo([stage.bridge])).length);
 assert.equal(retail1.supports,871);
});
test('no mesh overlap or missed support across the carried bridge into the landing, with 2.10 m headroom',()=>{
 const obstruct=new Set();let count=0;
 for(let i=0;i<=140;i++)for(let j=0;j<=12;j++){
  const u=-2.49-.013+(-7.65+2.49+.013)*i/140,v=b.V-.60+j*.1,p=b.pos(u,v);
  assert.equal(findMeshes(down(p)).size,1,'support gap or double floor '+[u,v]);
  clear(p,[...native,...guards]).forEach(q=>obstruct.add((q.object??q.o).name||(q.object??q.o).geometry.type));
  count++;
 }
 const {u0,u1,v0,v1}=stage.landing;
 for(let i=0;i<=24;i++)for(let j=0;j<=24;j++){
  const p=b.pos(u0+(u1-u0)*i/24,v0+(v1-v0)*j/24);
  assert.equal(findMeshes(down(p)).size,1,'landing overlap/gap');
  clear(p,[...native,...guards]).forEach(q=>obstruct.add((q.object??q.o).name||(q.object??q.o).geometry.type));
  count++;
 }
 console.log({floorAndClearanceSampleSets:count,obstruct:[...obstruct]});
 assert.deepEqual([...obstruct],[]);
 assert(down(b.pos(-4,b.V),meshInfo([stage.bridge])).length,'removing bridge loses actual support');
 assert(!down(b.pos(-2.10,b.V)).length,'no phantom route beyond the stair landing datum');
});
test('old uninterrupted guard blocks crossing; new local gate passes, with both rails and closed sector ends',()=>{
 for(const v of [3.52,3.82,4.12,4.42,4.72])for(const h of [.18,.67,1.10]){
  const p=b.pos(-2.55,v),q=b.pos(-7.25,v);
  for(const [x,z] of [[p,q],[q,p]]){
   assert(!cast(wm(x,Y+h),wm(z,Y+h),guards).length,'bridge is blocked by new guard');
  }
  if(h<1.1)assert(cast(wm(p,Y+h),wm(q,Y+h),originalGuard).length,'closed-ring negative control missing');
 }
 for(const u of [-2.55,-3,-4,-4.6])for(const sign of [-1,1]){
  const p=b.pos(u,b.V),q=b.pos(u,b.V+sign*1.10);
  assert(cast(wm(p,Y+.65),wm(q,Y+.65),guards).some(o=>o.object.name.includes('bridge guard')));
 }
 for(const k of [b.lo,b.hi]){
  const p=nominal(8.55,k-1),q=nominal(8.55,k+1);
  assert(cast(wm(p,Y+.65),wm(q,Y+.65),guards).some(o=>o.object.name.includes('Closed end')));
 }
});
test('sweep actual public ring center: bounded sector remains supported and an unrestricted 360° route is blocked by old wing',()=>{
 const blockers=new Set();
 for(let k=b.lo+2;k<=b.hi-2;k+=.5)for(const r of [7.50,8.06,8.6,9.14,9.70]){
  const p=nominal(r,k);
  assert(down(p).some(o=>o.object===stage.floor));
  for(const hit of clear(p,native))blockers.add((hit.object??hit.o).name||(hit.object??hit.o).geometry.type);
 }
 assert.deepEqual([...blockers],[]);
 let volumeSamples=0;
 for(let k=b.lo+.1;k<b.hi;k+=.74)for(let r=b.inner+.02;r<b.outer;r+=.24){
  const p=nominal(r,k);
  for(const y of [Y-.40,Y-.20,Y-.02])assert.equal(solid(p,y,native).length,0,'native slab volume intersects old solid '+[k,r,y]);
  volumeSamples+=3;
 }
 let oldBlockCount=0;
 for(let k=0;k<b.divisions;k++){if(clear(nominal(8.6,k),native).length)oldBlockCount++;}
 assert(oldBlockCount>20,'full public loop should conflict with retained legacy building');
 console.log({unrestrictedRingAnglesBlocked:oldBlockCount,outOf:b.divisions,volumeSamples});
});
