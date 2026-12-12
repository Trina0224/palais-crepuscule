import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {buildRetailStair1F2F,retailStairSpec as f} from '../src/retail-stair-1f-2f.mjs';
import {buildRetailReceiving2F} from '../src/retail-ring-receiving-2f.mjs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const h=JSON.parse(source.slice(source.indexOf('Response(')+9,source.lastIndexOf(',{headers:')));
const native=h.slice(h.indexOf('const mat='),h.indexOf('function view(')), model=h.slice(h.indexOf('const lobby1FSpec='),h.indexOf('function unionArea6F'));
const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
const doc={createElement(){return{getContext:()=>ctx}}};
const v=new Function('T','document',`const scene=new T.Scene();${native}${model}return {scene,wing1,wing1Trim,wing1ArrivalBlock,hotelRearFacade,podium,podiumDetail,buildHotelArrival1F,buildHotelGrandSpecimen,hotelArrival1FSpec,lobby1FSpec,reception1FSpec,buildPalaceLobby1F,addPalaceReception1F,makePalaceReceptionWalk1F,buildRetailArrival1F,retailArrival1FSpec};`)(T,doc);
const side=v.buildHotelArrival1F(T,v.wing1,v.wing1ArrivalBlock,v.hotelRearFacade,v.scene.children,v.hotelArrival1FSpec,v.lobby1FSpec,v.reception1FSpec,v.buildPalaceLobby1F,v.addPalaceReception1F,v.makePalaceReceptionWalk1F);
v.buildHotelGrandSpecimen(T,{scene:v.scene,wing:v.wing1,wingTrim:v.wing1Trim,side}).install();
const old=v.buildRetailArrival1F(T,v.scene,v.podium,v.podiumDetail,v.retailArrival1FSpec,doc);
const receive=buildRetailReceiving2F(T), stair=buildRetailStair1F2F(T,old,receive);
stair.oldWall.visible=false;stair.oldSign.visible=false;v.scene.add(stair.root,receive.root);
v.scene.updateMatrixWorld(true);
const {world}=stair;let p=world.spawn, moves=0;
const path=[...stair.path,...stair.path.slice(0,-1).reverse()];
const samples=[];
for(const [x,z] of path){
 const s=world.local(p),dx=x-s.x,dz=z-s.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.045));
 for(let i=0;i<n;i++){p=world.step(p,dx/n,dz/n);samples.push(world.local(p));moves++;}
 const q=world.local(p);
 assert(Math.hypot(q.x-x,q.z-z)<.02,'Blocked before '+[x,z]);
}


const pathMeshes=[],all=[];
v.scene.traverseVisible(o=>{
 if(!o.isMesh||o===stair.guide||o.name==='Retail in-floor wayfinding'||o.name==='Retail stair orientation inlay')return;
 const g=o.geometry;g.computeBoundingBox();const b=g.boundingBox.clone().applyMatrix4(o.matrixWorld);
 if(!b.isEmpty())all.push([o,b]);
 if(o===old.ramp||o===old.slab||o.geometry.parameters?.width===240||stair.elements.includes(o)||
   [stair.lower,stair.mid,stair.tie,receive.floor,receive.bridge].includes(o))pathMeshes.push(o);
});
const ray=(a,b,filter=()=>true)=>{
 const bbox=new T.Box3().setFromPoints([a,b]).expandByScalar(.00002),
  direction=b.clone().sub(a),length=direction.length();
 const selected=all.filter(([o,p])=>filter(o)&&p.intersectsBox(bbox)).map(([o])=>o);
 return new T.Raycaster(a,direction.normalize(),0,length).intersectObjects(selected,false);
};
const W=({x,z},y)=>new T.Vector3(x+f.center[0],y,z+f.center[1]);
let count=0,clear=0;const fails=new Map();
for(let i=0;i<samples.length;i+=4){
 const p=samples[i];
 for(const j of [-.25,0,.25]){
  // Perpendicular lane when moving normally on each straight leg.
  const n=samples[Math.min(i+1,samples.length-1)],vX=n.x-p.x,vZ=n.z-p.z,norm=Math.hypot(vX,vZ)||1;
  const q={x:p.x-vZ/norm*j,z:p.z+vX/norm*j};
  const hits=ray(W(q,p.y+.025),W(q,p.y-.025),o=>pathMeshes.includes(o));
  if(!hits.some(h=>Math.abs(h.point.y-p.y)<1e-5)){
   // A side sample at a turn can already be over an adjoining tread; center
   // is the controlling floor, not side-foot Y equality at the nosing.
   if(j===0)fails.set('support'+i,[i,p,q,hits.map(h=>h.object.name)]);
  }else count++;
  const over=ray(W(q,p.y+.27),W(q,p.y+2.10));
  if(over.length)fails.set('head'+(over[0].object.name||over[0].object.geometry.type),[i,p,q,over[0].point.y]);
  else clear++;
 }
}


test('shipping Worker serializes the tested stair and receiving geometry without changing the retail launcher',()=>{
 assert.ok(h.includes(buildRetailStair1F2F.toString()));assert.ok(h.includes(buildRetailReceiving2F.toString()));
 assert.match(h,/stage.world=stairs.world;stage.vertical=stairs;stage.receiving=receiving/);
 assert.match(h,/enterWalk5F\(retailArrivalStage.world,retailArrivalButton,Math.PI/);
 assert.match(h,/id="walkHotelArrival1F"/);assert.match(h,/id="walkHotelGrand1F"/);
});
test('one actor walks from native grade to actual Y6 landing and back on 36 physical treads',()=>{
 assert.equal(stair.elements.length,36);assert.equal(Math.max(...samples.map(p=>p.y)),6);
 assert.ok(samples.some(p=>p.y===3));assert.equal(moves,1841);
 const tolerance=1e-5;
 const maxChange=Math.max(...samples.slice(1).map((p,i)=>Math.abs(p.y-samples[i].y)));
 assert.ok(maxChange<=1/6+tolerance);
 assert.equal(count,1383);assert.equal(clear,1383);
 assert.equal(fails.size,0,JSON.stringify([...fails]));
});
test('rails are physically off the walking faces and lateral movement cannot cross the flight gap',()=>{
 const rails=stair.root.children.filter(o=>o.name==='Retail continuous stair guard rail'&&o.geometry.parameters.height>4.8);
 assert.ok(rails.length>=12);
 const first=rails.filter(o=>o.geometry.parameters.width===.065&&o.position.y<3);
 assert.equal(first.length,2);
 const v=first.map(o=>stair.project(o.position.x,o.position.z)[1]).sort((a,b)=>a-b);
 assert.ok(v[1]-v[0]-.065>=1.34);
 const guardMeshRange=o=>{
  const a=o.geometry.attributes.position,r=[];
  for(let i=0;i<a.count;i++){
   const w=o.localToWorld(new T.Vector3().fromBufferAttribute(a,i));
   r.push(stair.project(w.x-f.center[0],w.z-f.center[1])[1]);
  }
  return [Math.min(...r),Math.max(...r)];
 };
 for(const lane of [f.lowerV,f.upperV]){
  const atLane=stair.root.children.filter(o=>{
   if(!['Retail stair guard newel','Retail continuous stair guard rail'].includes(o.name))return false;
   const [u,v]=stair.project(o.position.x,o.position.z);
   const y=o.position.y;
   return u>-2.51&&u<2.40&&Math.abs(Math.abs(v-lane)-.706)<1e-4&&
    (lane===f.lowerV?y<4:y>3);
  });
  assert.ok(atLane.length>=12);
  for(const o of atLane){
   const [min,max]=guardMeshRange(o);
   assert.ok(max<=lane-.67||min>=lane+.67,o.name+' projects into the real clear lane');
  }
 }
 const u=.55, [x,z]=stair.at(u,f.lowerV),top=(Math.floor((u-f.uStart)/f.going)+1)*f.rise;
 const a={x:x+f.center[0],z:z+f.center[1],y:top};
 let b=a;
 for(let i=0;i<120;i++)b=stair.world.step(b,f.normal[0]*.07,f.normal[1]*.07);
 assert.equal(b.y,a.y);
 assert.ok(stair.project(stair.world.local(b).x,stair.world.local(b).z)[1]<f.lowerV+f.halfWidth);
});

