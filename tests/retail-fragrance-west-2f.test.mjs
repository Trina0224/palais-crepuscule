import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
import {buildRetailStair1F2F} from '../src/retail-stair-1f-2f.mjs';
import {buildRetailReceiving2F} from '../src/retail-ring-receiving-2f.mjs';
import {buildWestFragranceAtelier2F} from '../src/retail-fragrance-west-2f.mjs';
const base='920c766ef5f642ce806836fa0996990fa5baddae';
const west='417e124ad41bddce33fd8424c6d7dfb9ba246cf1';
const git=(sha,path)=>execFileSync('git',['show',sha+':'+path],{encoding:'utf8',cwd:new URL('../',import.meta.url)});
const moduleOf=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
const h=await (await moduleOf(git(base,'worker.js'))).default.fetch().text();
const {buildWestRetailGallery2F}=await moduleOf(git(west,'src/retail-gallery-west-2f.mjs'));
const native=h.slice(h.indexOf('const mat='),h.indexOf('function view('));
const model=h.slice(h.indexOf('const lobby1FSpec='),h.indexOf('function unionArea6F'));
const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
const doc={createElement(){return{getContext:()=>ctx}}};
const v=new Function('T','document',`const scene=new T.Scene();${native}${model}
 return {scene,wing1,wing1Trim,wing1ArrivalBlock,hotelRearFacade,podium,podiumDetail,
 buildHotelArrival1F,buildHotelGrandSpecimen,hotelArrival1FSpec,lobby1FSpec,reception1FSpec,
 buildPalaceLobby1F,addPalaceReception1F,makePalaceReceptionWalk1F,buildRetailArrival1F,retailArrival1FSpec};`)(T,doc);
const side=v.buildHotelArrival1F(T,v.wing1,v.wing1ArrivalBlock,v.hotelRearFacade,v.scene.children,v.hotelArrival1FSpec,v.lobby1FSpec,v.reception1FSpec,v.buildPalaceLobby1F,v.addPalaceReception1F,v.makePalaceReceptionWalk1F);
v.buildHotelGrandSpecimen(T,{scene:v.scene,wing:v.wing1,wingTrim:v.wing1Trim,side}).install();
const arrival=v.buildRetailArrival1F(T,v.scene,v.podium,v.podiumDetail,v.retailArrival1FSpec,doc);
const sector=buildRetailReceiving2F(T),stair=buildRetailStair1F2F(T,arrival,sector);
stair.oldWall.visible=false;stair.oldSign.visible=false;
const jewelry=buildWestRetailGallery2F(T,sector),atelier=buildWestFragranceAtelier2F(T,sector);
v.scene.add(sector.root,stair.root,jewelry.root,atelier.root);v.scene.updateMatrixWorld(true);
const [cx,cz]=sector.bounds.center,Y=6,p=atelier.fromLocal;
const wm=([x,z],y)=>new T.Vector3(x+cx,y,z+cz);
function info(o){
 o.geometry.computeBoundingBox();
 return {o,a:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld),m:o.matrixWorld.clone().invert()};
}
const support=[info(sector.floor),info(sector.bridge)],solids=[];
v.scene.traverseVisible(o=>{if(o.isMesh&&o!==sector.floor&&o!==sector.bridge)solids.push(info(o));});
const rc=new T.Raycaster();
function ray(a,b,ms){
 const d=b.clone().sub(a),bb=new T.Box3().setFromPoints([a,b]).expandByScalar(.00001);
 rc.set(a,d.clone().normalize());rc.far=d.length();
 return rc.intersectObjects(ms.filter(q=>q.a.intersectsBox(bb)).map(q=>q.o),false);
}
const box=(v,ms)=>ms.find(q=>q.o.geometry.type==='BoxGeometry'&&q.a.containsPoint(v)&&q.o.geometry.boundingBox.containsPoint(v.clone().applyMatrix4(q.m)));
function floor(pos,s=support){return ray(wm(pos,Y+.06),wm(pos,Y-.06),s).some(q=>Math.abs(q.point.y-Y)<1e-5);}
function obstruction(pos,ss=solids){
 const head=ray(wm(pos,Y+.02),wm(pos,Y+2.10),ss)[0]?.object;
 return head??[.08,.5,1.12,1.64,2.09].map(h=>box(wm(pos,Y+h),ss)?.o).find(Boolean);
}
const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function line(a,b,ds=.05){
 const n=Math.max(1,Math.ceil(dist(a,b)/ds));return Array.from({length:n+1},(_,i)=>a.map((v,j)=>v+(b[j]-v)*i/n));
}
function arc(r,a,b,ds=.05){
 const n=Math.ceil(r*Math.abs(b-a)/ds);return Array.from({length:n+1},(_,i)=>polar(r,a+(b-a)*i/n));
}
const r=8.60;
const from=polar(r,jewelry.theta),threshold=p(r,0),sample=atelier.smellStand,seat=atelier.seatFront;
const route=[...arc(r,jewelry.theta,atelier.theta),...line(threshold,p(12.16,0)),...line(p(12.16,0),sample),...line(sample,seat)];
const canPlace=(x,ss=solids,s=support)=>{
 for(let k=-1;k<8;k++){
  const a=k*Math.PI/4;
  const pt=k<0?x:[x[0]+.26*Math.cos(a),x[1]+.26*Math.sin(a)];
  if(!floor(pt,s)||obstruction(pt,ss))return false;
 }
 return true;
};
test('exact v0.15.21 still has independent retail stair world and blocks travel beyond the live 2F receiving limit',()=>{
 assert.equal(arrival.supports,871);
 for(const fn of [buildRetailStair1F2F,buildRetailReceiving2F])assert(h.includes(fn.toString()));
 const last=stair.path.at(-1),pos={x:cx+last[0],z:cz+last[1],y:6};
 assert.equal(stair.position(from[0],from[1],Y),null);
 let q=pos;
 for(let i=0;i<150;i++){
  const dx=from[0]+cx-q.x,dz=from[1]+cz-q.z,L=Math.hypot(dx,dz);
  q=stair.world.step(q,.045*dx/L,.045*dz/L);
 }
 assert(dist([q.x-cx,q.z-cz],from)>1);
 assert.equal(atelier.root.userData.operable,false);
});
test('new fragrance bays do not reduce the 2.20m strip; true Y6 support, door head and 1.50m turn',()=>{
 let samples=0;
 for(let ia=0;ia<=84;ia++)for(let ir=0;ir<=22;ir++){
  const a=jewelry.theta+(atelier.theta-jewelry.theta)*ia/84,q=polar(7.5+ir*.1,a);
  assert(floor(q)&&!obstruction(q),JSON.stringify(q));samples++;
 }
 for(let ir=0;ir<=65;ir++)for(let it=0;it<=12;it++){
  const q=p(r+(12.16-r)*ir/65,-.60+.10*it);
  assert(floor(q)&&!obstruction(q),JSON.stringify(q));samples++;
 }
 const {r0,r1,w0,w1}=atelier.turn;
 for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
  const q=p(r0+(r1-r0)*i/20,w0+(w1-w0)*j/20);
  assert(floor(q)&&!obstruction(q),JSON.stringify(q));samples++;
 }
 for(const w of [-.88,0,.88])for(const y of [.10,1.65,2.41])assert(!ray(wm(p(10.23,w),Y+y),wm(p(10.62,w),Y+y),solids).length);
 assert(ray(wm(p(10.23,0),Y+2.43),wm(p(10.62,0),Y+2.43),solids).some(q=>q.object.name==='Atelier header'));
 console.log({meshSupportAndHeadroom:samples});
});
test('0.26m body footprint can pause at each distinct fixture and return; real obstructions fail closed',()=>{
 let now=from;const steps=[...route,...route.slice().reverse()];
 for(const q of steps){assert(dist(q,now)<.08);assert(canPlace(q),JSON.stringify(q));now=q;}
 assert(dist(now,from)<1e-10);assert(canPlace(sample));assert(canPlace(seat));
 assert(!canPlace(p(12.16,-1.26)));assert(!canPlace(p(12.16,1.26)));
 assert(!canPlace(p(13.0,0)),'body cannot overlap rear wall');
 assert(!canPlace(p(12.16,0),solids,[info(sector.bridge)]),'removing actual support fails closed');
 const plug=new T.Mesh(new T.BoxGeometry(.08,2.42,1.80));
 const [x,z]=p(10.44,0);plug.position.set(cx+x,Y+1.21,cz+z);plug.rotation.y=-atelier.theta;plug.updateWorldMatrix(true,true);
 assert(!canPlace(p(10.43,0),[...solids,info(plug)]),'temporary emissive signage cannot hide a blocked door');
 const unguarded=polar(r,sector.bounds.hi*2*Math.PI/sector.bounds.divisions+.024);
 assert(!canPlace(unguarded),'sector end must not be treated as ring continuation');
 console.log({reversibleBodyMovementSubsteps:steps.length});
});
