import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {buildRetailReceiving2F} from '../src/retail-ring-receiving-2f.mjs';
import {buildRetailStair1F2F} from '../src/retail-stair-1f-2f.mjs';
import {buildWestRetailGallery2F,prepareWestRetailWalk2F} from '../src/retail-gallery-west-2f.mjs';
const source=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(source.slice(source.indexOf('Response(')+9,source.lastIndexOf(',{headers:')));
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
scene.add(sector.root,stairs.root,shop.root);scene.updateMatrixWorld(true);
const Y=6,center=sector.bounds.center,boxTypes=new Set(['BoxGeometry']);
const info=o=>{o.geometry.computeBoundingBox();return {o,a:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld),m:o.matrixWorld.clone().invert()};};
const walls=[];
scene.traverseVisible(o=>{if(o.isMesh&&o!==sector.floor&&o!==sector.bridge)walls.push(info(o));});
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
const fromAngle=Math.atan2(shop.start[1],shop.start[0])+2*Math.PI;
const aSamples=between([fromAngle],[shop.theta],90).map(p=>p[0]);
const radial=between([Math.hypot(...shop.start)],[12.23],75).map(p=>p[0]);
test('1F unchanged: real 2.20 m public strip and clear 1.72 m gallery entrance into physical turn',()=>{
 assert.equal(retail1.supports,871);assert.ok(shop.root.userData.requiresVerifiedWalkDomain);
 let samples=0;
 for(const phi of aSamples)for(let i=0;i<=22;i++){mast(polar(7.50+i*.1,phi),walls);samples++;}
 for(const r of radial)for(let i=0;i<=12;i++){mast(shop.p(r,-.60+i*.1),walls);samples++;}
 for(const r of between([shop.turn.r0],[shop.turn.r1],20).map(p=>p[0]))for(const w of between([shop.turn.w0],[shop.turn.w1],20).map(p=>p[0])){mast(shop.p(r,w),walls);samples++;}
 for(const w of [-.84,0,.84])for(const y of [.05,1.67,2.4])assert(!ray(wm(shop.p(10.22,w),Y+y),wm(shop.p(10.45,w),Y+y),walls).length);
 const aperture=shop.door.w1-shop.door.w0;assert.equal(aperture,1.72);
 console.log({sampledSupportAndClearance:samples});
});
test('same supported route returns to receiving position, neither missing floor nor door plug passes',()=>{
 const r=Math.hypot(...shop.start),way=[...aSamples.map(a=>polar(r,a)),...radial.map(r=>shop.p(r,0))];
 let x=shop.start;
 for(const p of [...way,...way.slice().reverse()]){
  assert(Math.hypot(p[0]-x[0],p[1]-x[1])<.08,'step is not continuous');mast(p,walls);x=p;
 }
 assert(Math.hypot(x[0]-shop.start[0],x[1]-shop.start[1])<1e-10);
 assert(!ground(shop.end,walls).length,'remove guarded receiving slab: original scene and shop fixtures do not create a walk surface');
 for(const s of [-1,1]){
  const y=Y+.50;
  assert(ray(wm(shop.p(12,0),y),wm(shop.p(12,s*1.55),y),walls).some(h=>h.object.name.includes('case base')));
 }
 const plug=new T.Mesh(new T.BoxGeometry(.1,2.42,1.72));plug.name='negative blocked gallery portal';
 const [px,pz]=shop.p(10.33,0);plug.position.set(center[0]+px,Y+1.21,center[1]+pz);plug.rotation.y=-shop.theta;
 plug.updateWorldMatrix(true,true);
 assert(ray(wm(shop.p(10.22,0),Y+1.67),wm(shop.p(10.45,0),Y+1.67),[...walls,info(plug)]).some(h=>h.object===plug));
});

test('same retail controller completes native exterior to gallery and back without a position jump',()=>{
 assert.ok(html.includes(buildWestRetailGallery2F.toString()));
 assert.ok(html.includes(prepareWestRetailWalk2F.toString()));
 assert.match(html,/enterWalk5F\(retailArrivalStage.world,retailArrivalButton,Math.PI/);
 const {world}=stairs;
 const path=[...stairs.path,...west.waypoints],route=[...path,...path.slice(0,-1).reverse()];
 let p=world.spawn,nudges=0,sawShop=false;
 for(const [x,z] of route){
  const start=world.local(p),dx=x-start.x,dz=z-start.z;
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.045));
  for(let i=0;i<n;i++){
   const a=world.local(p);p=world.step(p,dx/n,dz/n);const b=world.local(p);
   assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.04501);
   assert.ok(Math.abs(a.y-b.y)<=1/6+1e-5);
   if(west.display(b.x,b.z)&&b.y===6)sawShop=true;
   nudges++;
  }
  const end=world.local(p);assert.ok(Math.hypot(end.x-x,end.z-z)<.018,JSON.stringify({end,x,z}));
 }
 assert.ok(sawShop);assert.ok(nudges>2100);console.log({sameActorNudges:nudges});
 assert.ok(Math.abs(p.y+.10)<1e-6);
});
test('body cannot cross display cases, untouched ring region, or back wall',()=>{
 const {world}=stairs,c=Math.cos(shop.theta),s=Math.sin(shop.theta);
 const go=([x,z],dx,dz)=>{let p={x:x+center[0],z:z+center[1],y:6};
  for(let i=0;i<160;i++)p=world.step(p,dx*.07,dz*.07);return world.local(p);
 };
 for(const side of [-1,1]){
  const q=go(shop.end,-s*side,c*side);
  assert.ok(Math.abs(-q.x*s+q.z*c)<.76);assert.equal(q.y,6);
 }
 const rear=go(shop.end,c,s);assert.ok(rear.x*c+rear.z*s<12.75);
 const phi=160*Math.PI/180;
 const p0=polar(8.6,phi);
 const outer=go(p0,Math.cos(phi),Math.sin(phi));const inner=go(p0,-Math.cos(phi),-Math.sin(phi));
 assert.ok(Math.hypot(outer.x,outer.z)<9.46);
 assert.ok(Math.hypot(inner.x,inner.z)>7.74);
});

