import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {hotelArrival1FSpec,buildHotelArrival1F} from '../src/hotel-arrival-1f.mjs';
const worker=await readFile(new URL('../worker.js',import.meta.url));
const {default:module}=await import('data:text/javascript;base64,'+worker.toString('base64'));
const js=(await module.fetch().text()).match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const fixture=()=>{
 const fake={createElement:()=>({getContext:()=>new Proxy({}, { get:()=>()=>{} })})};
 const legacyCode=js.slice(js.indexOf('const mat='),js.indexOf('function view('));
 const modelCode=js.slice(js.indexOf('const lobby1FSpec='),js.indexOf('function unionArea6F'));
 return new Function('T','document',`const scene=new T.Scene();${legacyCode}
  ${modelCode}
  return {scene,wing1,back:wing1ArrivalBlock,facade:hotelRearFacade,lobby1FSpec,reception1FSpec,
   hotelArrival1FSpec,buildHotelArrival1F,buildPalaceLobby1F,addPalaceReception1F,makePalaceReceptionWalk1F};`)(T,fake);
};
const build=(f)=>f.buildHotelArrival1F(T,f.wing1,f.back,f.facade,f.scene.children,f.hotelArrival1FSpec,f.lobby1FSpec,f.reception1FSpec,f.buildPalaceLobby1F,f.addPalaceReception1F,f.makePalaceReceptionWalk1F);
const ray=(g,meshes,a,b)=>{
 g.updateWorldMatrix(true,true);
 const x=g.localToWorld(new T.Vector3(...a)),y=g.localToWorld(new T.Vector3(...b));
 return new T.Raycaster(x,y.clone().sub(x).normalize(),0,x.distanceTo(y)).intersectObjects(meshes,true);
};
const close=(a,b)=>assert(Math.abs(a-b)<1e-5,`${a} != ${b}`);
test('real exterior backing and original rear facade are cut only at the native hotel threshold',()=>{
 const f=fixture(),s=build(f);
 assert.deepEqual(f.hotelArrival1FSpec,hotelArrival1FSpec);assert.equal(f.buildHotelArrival1F.toString(),buildHotelArrival1F.toString());
 assert.equal(s.root.parent,null);assert(s.podiumClearance>.85);
 const [u,v,z0,z1]=hotelArrival1FSpec.opening;
 close(v-u,2.40);close(z1-z0,.80);
 const [a,b,c,d]=hotelArrival1FSpec.floor;
 const boxes=s.shell.map(o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().translate(o.position);});
 const volume=k=>k.isEmpty()?0:k.getSize(new T.Vector3()).toArray().reduce((a,b)=>a*b,1);
 for(let i=0;i<boxes.length;i++)for(const j of boxes.slice(i+1))assert(volume(boxes[i].clone().intersect(j))<1e-4,'overlapping replacement volumes');
 assert(Math.abs(boxes.reduce((v,b)=>v+volume(b),0)-(38*15*13-(b-a)*(d-c)*hotelArrival1FSpec.roof-(v-u)*(z1-z0)*hotelArrival1FSpec.head))<.001);
 for(const x of [u+.02,-25,-24.50,v-.02])for(const y of [.05,1.10,2.09,3.80]){
  assert(ray(f.wing1,[f.back],[x,y,-13.8],[x,y,-12.1]).length,'none in original sealed backing');
  assert(!ray(s.root,s.root.children,[x,y,-13.8],[x,y,-12.13]).length,'entry is visually covered');
 }
 const facadeRemainder=f.facade.children.filter(o=>!s.preserveComponents.includes(o));
 for(const x of [-29,-27.9,-26.2,-25.2,-24.6,-23.25,-21.25,-18])for(const y of [.08,1.30,2.40,3.80,3.92,5.55,8.35,14.90]){
  if(x>=u&&x<=v&&y<3.85)continue;
  assert(ray(s.root,s.shell,[x,y,-13.82],[x,y,-12.22]).length,'old shell occupancy lost '+[x,y]);
  // Remaining facade elements use the exact original meshes.
  assert(facadeRemainder.every(o=>o.parent===f.facade));
 }
 for(const x of [u-.20,v+.20])assert(ray(s.root,s.root.children,[x,.12,-13.48],[x,.12,-13.05]).length,'plinth absent outside doorway');
 const floors=s.root.children.filter(o=>['physical slab','exterior approach slab'].includes(o.name));
 for(const [x,X,z,Z] of [s.profile.arrival,s.profile.reception,s.profile.waiting])for(let i=0;i<=15;i++)for(let j=0;j<=30;j++){
  const a=x+(X-x)*i/15,b=z+(Z-z)*j/30;
  close(ray(s.root,floors,[a,.18,b],[a,-.08,b])[0]?.point.y,0);
 }
});
test('one native movement state crosses the visible aperture out and back, with collision and support fail-closed',()=>{
 const f=fixture(),s=build(f);
 const q=s.walk;let p=q.spawn;
 const travel=(x,z,n)=>{for(let i=0;i<n;i++)p=q.step(p,x,z);};
 assert(p.z< -15.65);
 travel(0,.08,67);assert(p.z> -10.55&&p.z< -10.15);travel(-.08,0,70);assert(p.x< -27.8);
 travel(.08,0,95);travel(0,.08,140);assert(p.z<=-6.3599);travel(-.08,0,90);assert(p.x< -27.7);
 travel(.08,0,95);travel(0,-.08,195);assert(p.z< -15.70&&p.z>=-16.291);
 assert(!q.allowed(-26.14,-13));assert(!q.allowed(-25,-16.64));assert(!q.allowed(-25,-5.85));
 const repeat=()=>f.makePalaceReceptionWalk1F(T,s.root,s.profile);
 const slab=s.root.getObjectByName('exterior approach slab');
 slab.position.z-=.08;assert.throws(repeat,/support|clearance/);slab.position.z+=.08;
 const plug=new T.Mesh(new T.BoxGeometry(1.8,1.2,.14));plug.position.set(-25,.6,-12.9);s.root.add(plug);assert.throws(repeat,/support|clearance/);plug.removeFromParent();
 const fixtureMesh=s.root.getObjectByName('waiting bench');fixtureMesh.position.z-=.50;assert.throws(repeat,/support|clearance/);
 const blocker=new T.Mesh(new T.BoxGeometry(.08,.20,.10));blocker.position.copy(f.wing1.localToWorld(new T.Vector3(-25,.1,-13.8)));f.scene.add(blocker);
 assert.throws(()=>build(f),/legacy geometry/);
});
