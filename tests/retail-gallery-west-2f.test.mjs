import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
import {buildRetailReceiving2F} from '../src/retail-ring-receiving-2f.mjs';
import {buildWestRetailGallery2F} from '../src/retail-gallery-west-2f.mjs';
const REF='4c11a1d164d210780a556798847cf8776c2f992b';
const git=(path)=>execFileSync('git',['show',REF+':'+path],{encoding:'utf8',cwd:new URL('../',import.meta.url)});
const moduleOf=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
const html=await (await moduleOf(git('worker.js'))).default.fetch().text();
const {buildRetailArrival1F,retailArrival1FSpec}=await moduleOf(git('src/retail-arrival-1f.mjs'));
const code=html.slice(html.indexOf('const mat=(color,'),html.indexOf('function view(p,t)'));
const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
const doc={createElement(){return {getContext:()=>ctx};}};
const scene=new T.Scene();
const {podium,podiumDetail}=new Function('T','scene','document',code+'\nreturn {podium,podiumDetail};')(T,scene,doc);
scene.updateMatrixWorld(true);
const retail1=buildRetailArrival1F(T,scene,podium,podiumDetail,retailArrival1FSpec,doc);
const sector=buildRetailReceiving2F(T),shop=buildWestRetailGallery2F(T,sector);
scene.add(sector.root,shop.root);scene.updateMatrixWorld(true);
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
 assert.equal(retail1.supports,871);assert.equal(shop.root.userData.walkInProduction,false);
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
