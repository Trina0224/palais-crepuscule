import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
import {buildRetailReceiving2F} from '../src/retail-ring-receiving-2f.mjs';
import {buildRetailStair1F2F} from '../src/retail-stair-1f-2f.mjs';
import {buildWestRetailGallery2F,prepareWestRetailWalk2F} from '../src/retail-gallery-west-2f.mjs';
import {buildWestRestAlcove2F} from '../src/retail-rest-alcove-west-2f.mjs';
const BASE='d07026cbe2d9399efadfc1fb18bfc314b111e2a9', SCENT='6170d724aa5dbeb53c077b6b37b6eb9c539bce01';
const git=(sha,path)=>execFileSync('git',['show',sha+':'+path],{encoding:'utf8',cwd:new URL('../',import.meta.url)});
const mod=src=>import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const html=await (await mod(git(BASE,'worker.js'))).default.fetch().text();
const {buildWestFragranceAtelier2F}=await mod(git(SCENT,'src/retail-fragrance-west-2f.mjs'));
const native=html.slice(html.indexOf('const mat='),html.indexOf('function view('));
const model=html.slice(html.indexOf('const lobby1FSpec='),html.indexOf('function unionArea6F'));
const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
const doc={createElement(){return {getContext:()=>ctx};}};
const f=new Function('T','document',`const scene=new T.Scene();${native}${model}
return {scene,wing1,wing1Trim,wing1ArrivalBlock,hotelRearFacade,podium,podiumDetail,buildHotelArrival1F,
 buildHotelGrandSpecimen,hotelArrival1FSpec,lobby1FSpec,reception1FSpec,buildPalaceLobby1F,addPalaceReception1F,
 makePalaceReceptionWalk1F,buildRetailArrival1F,retailArrival1FSpec};`)(T,doc);
const {scene}=f;
const side=f.buildHotelArrival1F(T,f.wing1,f.wing1ArrivalBlock,f.hotelRearFacade,scene.children,
 f.hotelArrival1FSpec,f.lobby1FSpec,f.reception1FSpec,f.buildPalaceLobby1F,f.addPalaceReception1F,f.makePalaceReceptionWalk1F);
f.buildHotelGrandSpecimen(T,{scene,wing:f.wing1,wingTrim:f.wing1Trim,side}).install();
const retail1=f.buildRetailArrival1F(T,scene,f.podium,f.podiumDetail,f.retailArrival1FSpec,doc);
const sector=buildRetailReceiving2F(T),shop=buildWestRetailGallery2F(T,sector),west=prepareWestRetailWalk2F(T,shop,doc);
const stairs=buildRetailStair1F2F(T,retail1,sector,undefined,west);
stairs.oldWall.visible=false;stairs.oldSign.visible=false;
const scent=buildWestFragranceAtelier2F(T,sector),rest=buildWestRestAlcove2F(T,sector,doc);
scene.add(sector.root,stairs.root,shop.root,scent.root,rest.root);scene.updateMatrixWorld(true);
const Y=6,center=sector.bounds.center,boxTypes=new Set(['BoxGeometry']);
const info=o=>{o.geometry.computeBoundingBox();return {o,a:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld),m:o.matrixWorld.clone().invert()};};
const walls=[];
scene.traverseVisible(o=>{if(o.isMesh&&o!==sector.floor&&o!==sector.bridge&&o!==rest.arrow&&o!==west.arrows)walls.push(info(o));});
const support=[info(sector.floor),info(sector.bridge)];
const wm=([x,z],y)=>new T.Vector3(center[0]+x,y,center[1]+z);
const tool=new T.Raycaster();
const ray=(a,b,ms)=>{
 const d=b.clone().sub(a),zone=new T.Box3().setFromPoints([a,b]).expandByScalar(1e-6);
 tool.set(a,d.clone().normalize());tool.far=d.length();
 return tool.intersectObjects(ms.filter(q=>q.a.intersectsBox(zone)).map(q=>q.o),false);
};
const ground=(p,ms=support)=>ray(wm(p,Y+.07),wm(p,Y-.07),ms);
const occupancy=(p,d,ms)=>ms.some(({o,a,m})=>boxTypes.has(o.geometry.type)&&a.containsPoint(d)&&o.geometry.boundingBox.containsPoint(d.clone().applyMatrix4(m)));
const mast=(p,ms)=>{
 assert.equal(new Set(ground(p).map(q=>q.object)).size,1,'route support '+p);
 assert(!ray(wm(p,Y+.01),wm(p,Y+2.10),ms).length,'headroom ray '+p);
 assert(![.08,.48,1.1,1.64,2.09].some(h=>occupancy(p,wm(p,Y+h),ms)),'route solid '+p);
};
const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
const between=(p,q,n)=>Array.from({length:n+1},(_,k)=>p.map((x,i)=>x+(q[i]-x)*k/n));
const {p,theta,turn}=rest;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const leg=(a,b)=>between(a,b,Math.max(1,Math.ceil(dist(a,b)/.05)));
const arc=(r,a,b)=>between([a],[b],Math.ceil(r*Math.abs(a-b)/.05)).map(([a])=>polar(r,a));
function body(q,ms=walls,slab=support){
 for(let i=-1;i<8;i++){
  const a=i*Math.PI/4,pt=i<0?q:[q[0]+.26*Math.cos(a),q[1]+.26*Math.sin(a)];
  if(!ground(pt,slab).length||ray(wm(pt,Y+.016),wm(pt,Y+2.10),ms).length||
   [.03,.48,1.10,1.65,2.09].some(y=>occupancy(pt,wm(pt,Y+y),ms)))return false;
 }
 return true;
}
test('proves sector-end no-fit for the sampled scent-side parallel alternative, preserving the existing outer guards',()=>{
 assert.equal(retail1.supports,871);assert(html.includes(prepareWestRetailWalk2F.toString()));
 assert.ok(rest.sign&&rest.arrow);assert.equal(rest.root.userData.operable,false);
 const Ro=sector.bounds.outer-.13-.07; // inner face of retained physical outer guard
 const r=Ro-1.50;
 const end=sector.bounds.hi*2*Math.PI/sector.bounds.divisions;
 const edge=scent.theta+Math.asin(scent.room.w1/r);
 const chord=2*r*Math.sin((end-edge)/2); // before deducting sector end rail width
 assert(chord>1.20&&chord<1.35,'no-fit only applies to parallel 1.50 m turn at the bounded end');
 const through=ray(wm(polar(8.6,end-.024),Y+.62),wm(polar(8.6,end+.024),Y+.62),walls);
 assert(through.some(o=>o.object.name.includes('Closed end')));
 console.log({parallelSectorEndClearance:chord});
});
test('real 2.20 m ring strip and protected entry to the rest bay retain support, clearance and 1.50 m turn',()=>{
 const old=r=>Math.hypot(...r);
 let n=0;
 // The physical public strip remains clear in both directions across all three destinations.
 for(const [a] of between([shop.theta],[scent.theta],112)){
  for(let j=0;j<=22;j++){mast(polar(7.50+j*.10,a),walls);n++;}
 }
 for(const [r] of between([8.60],[12.19],80)){
  for(let j=0;j<=12;j++){mast(p(r,-.60+j*.10),walls);n++;}
 }
 for(const [r] of between([turn.r0],[turn.r1],20)){
  for(const [w] of between([turn.w0],[turn.w1],20)){mast(p(r,w),walls);n++;}
 }
 assert(old(rest.seatFront)<13.70);
 const spread=b=>Math.atan2(Math.max(-b.room.w0,b.room.w1),b.room.r0);
 assert(shop.theta+spread(shop)<theta-spread(rest),'rest envelope must not overlap jewelry');
 assert(theta+spread(rest)<scent.theta-spread(scent),'rest envelope must not overlap fragrance');
 assert(Math.hypot(rest.room.r1,rest.room.w1)<sector.bounds.outer-.20,'alcove alternative must stay inside outer guard');
 for(const o of rest.root.children.filter(o=>o.geometry.type==='BoxGeometry')){
  const {width,depth}=o.geometry.parameters;
  for(const a of [-1,1])for(const b of [-1,1]){
   const at=p(o.position.x+a*width/2,o.position.z+b*depth/2);
   assert(ground(at).length,'alcove mesh stands on air: '+o.name);
  }
 }
 for(const w of [-.92,0,.92])assert(!ray(wm(p(10.35,w),Y+.6),wm(p(10.69,w),Y+.6),walls).length);
 console.log({supportAndHeadroomSampleSets:n});
});
test('body moves continuously from scent door via actual ring to seat, and back, without passing furniture or removed support',()=>{
 const from=scent.fromLocal(10.8,0),hop=scent.fromLocal(8.60,0),k=p(8.60,0);
 const path=[...leg(from,hop),...arc(8.60,scent.theta,theta),...leg(k,rest.seatFront)];
 let now=from,n=0;
 for(const next of [...path,...path.slice().reverse()]){assert(dist(next,now)<.08);assert(body(next),String(next));now=next;n++;}
 assert(dist(now,from)<1e-9);
 assert(!body(rest.seatFront,walls,[info(sector.bridge)]));
 assert(!body(p(12.58,0)));assert(!body(p(13.05,0)));assert(!body(p(11.4,1.04)));
 // Insert a real box across the new entrance to prove geometry overrides wayfinding.
 const plug=new T.Mesh(new T.BoxGeometry(.075,2.25,1.88));
 const [x,z]=p(10.57,0);plug.position.set(center[0]+x,Y+1.125,center[1]+z);plug.rotation.y=-theta;plug.updateMatrixWorld(true,true);
 assert(!body(p(10.57,0),[...walls,info(plug)]));
 const old=stairs.world;const [x0,z0]=p(8.6,0),world={x:center[0]+x0,z:center[1]+z0,y:Y};
 assert.equal(stairs.position(x0,z0,Y),Y); // ring may already pass the projected arc in live v0.15.22
 const target=rest.seatFront;
 assert.equal(stairs.position(target[0],target[1],Y),null); // new alcove branch remains disabled
 assert.equal(old.local(world).y,Y);
 console.log({continuousBodyMovement:n});
});
