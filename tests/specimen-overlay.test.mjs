import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {buildConnected5F} from '../src/connected-5f.mjs';
import {buildElevatorCore,elevatorCore as e} from '../src/elevator-core.mjs';
import {buildExteriorSection5F,section5F as s} from '../src/exterior-section-5f.mjs';

// Independent solid-box oracle: no renderer clearance helper, sampling or WebGL.
// The two renderers emit axis-aligned structural boxes. Route overlays are
// rotated and nonphysical; east-shell lies wholly outside the protected X range.
class Group {
 constructor(){this.children=[];this.userData={};this.rotation={};this.position={};this.scale={};this.quaternion={};}
 add(o){this.children.push(o);o.parent=this;}
 updateWorldMatrix(){}
}
class Shape {constructor(){this.holes=[];}moveTo(){}lineTo(){}closePath(){}}
const T={Group,Shape,Path:Shape,ExtrudeGeometry:class{},MeshBasicMaterial:class{},
 Vector3:class{},Box3:class{setFromObject(o){return o.bounds;}}};
const legacy={bounds:{min:{x:10,z:-14},max:{x:22,z:20}}};
const box=(w,h,d,m,x,y,z,parent)=>{
 const o=new Group();o.bounds={x:[x-w/2,x+w/2],y:[y-h/2,y+h/2],z:[z-d/2,z+d/2]};
 parent.add(o);return o;
};
const mesh=(geometry,m,x,y,z,parent)=>{const o=new Group();parent.add(o);return o;};
const mat=()=>({});
const facade={updateWorldMatrix(){},children:Array.from({length:9},(_,i)=>({
 isGroup:true,position:{y:20.65},
 children:[{geometry:{parameters:{shapes:{getPoints:()=>[{x:-.85,y:0},{x:.85,y:0},{x:0,y:2.5}]}}}}],
 getWorldPosition:()=>({x:22.15,y:20.65,z:-12+i*3.5}),
 clone:()=>new Group(),matrixWorld:{decompose(){}}
}))};
const levels=[0,6,10.5,15,20,24.5];
function build(){
 return {
 room:buildExteriorSection5F(T,s,facade,legacy,{box,mesh,mat}),
 core:buildElevatorCore(T,e,s,levels,legacy,{box,mat})
 };
}
function solids(g,out=[]){
 for(const o of g.children){
  const role=o.userData.core??o.userData.pilot;
  if(o.bounds&&!['route','route-joint','room-interface'].includes(role))
   out.push({role,bounds:o.bounds});
  solids(o,out);
 }
 return out;
}
const EPS=1e-8;
function intersection(a,b){
 const lengths=['x','y','z'].map(k=>Math.min(a[k][1],b[k][1])-Math.max(a[k][0],b[k][0]));
 return lengths.every(n=>n>EPS)?lengths.reduce((a,b)=>a*b,1):0;
}
// Reserve the full shaft except the intentional 0.12 m front sill strip.
// Leave only a numerical epsilon at boundaries, not a sample-grid margin.
const voids=e.shafts.map(h=>({id:h.id,bounds:{
 x:[h.west,h.east],y:[e.floors[0].datum-e.floorThickness,e.floors.at(-1).datum+2.65],
 z:[h.north,h.front-e.thresholdDepth]
}}));
function conflicts(objects){
 return voids.flatMap(v=>objects.flatMap(o=>{
  const volume=intersection(v.bounds,o.bounds);
  return volume?[{shaft:v.id,role:o.role,volume}]:[];
 }));
}
test('independent core control preserves both continuous shaft interiors',()=>{
 assert.deepEqual(conflicts(solids(build().core)),[]);
});
test('v0.14.21 direct overlay reproduces both 5F slab plugs',()=>{
 const {room,core}=build();
 const failures=conflicts([...solids(core),...solids(room)]);
 assert.equal(failures.length,2,JSON.stringify(failures));
 for(const f of failures){
  assert.equal(f.role,'slab');
  assert(Math.abs(f.volume-2.4*.24*(3.5-.12))<1e-8);
 }
 assert.deepEqual(failures.map(f=>f.shaft),['C-L1','C-L2']);
});
test('oracle detects a thin off-centre obstruction missed by sparse rays',()=>{
 const v=voids[0].bounds;
 const tiny={role:'mutation',bounds:{x:[v.x[0]+.011,v.x[0]+.012],y:[21.123,21.124],z:[-12.123,-12.122]}};
 assert.equal(conflicts([tiny]).length,1);
 assert.equal(conflicts([{role:'boundary contact',bounds:{x:[v.x[1],v.x[1]+.1],y:[20,21],z:[-12,-11]}}]).length,0);
});
test('overlay gate rejects existing trial; excludes neither hidden solids nor plug slabs',()=>{
 const {room,core}=build();
 const gate=()=>assert.deepEqual(conflicts([...solids(core),...solids(room)]),[],
  'Shared native-coordinate geometry blocks elevator shafts');
 assert.throws(gate,/blocks elevator shafts/);
 room.visible=true;core.visible=true;
 assert.throws(gate,/blocks elevator shafts/);
});
test('v0.14.22 shared slice keeps both protected shaft interiors clear',()=>{
 const joined=buildConnected5F(T,s,e,facade,levels,legacy,{box,mesh,mat});
 assert.deepEqual(conflicts(solids(joined)),[]);
 // Negative control: reinsert the 5F room slab across the protected region.
 const blocked=conflicts([...solids(joined),...solids(build().room).filter(o=>o.role==='slab')]);
 assert.deepEqual(blocked.map(o=>o.shaft),['C-L1','C-L2']);
});
test('Worker embeds exactly the tested renderer functions and data',async()=>{
 const worker=await readFile(new URL('../worker.js',import.meta.url),'utf8');
 const envelope=worker.match(/return new Response\(("(?:[^"\\]|\\[\s\S])*")/);
 assert(envelope,'Worker envelope missing');
 const html=JSON.parse(envelope[1]);
 for(const renderer of [buildExteriorSection5F,buildElevatorCore,buildConnected5F])
  assert(html.includes(renderer.toString()),'Worker renderer drift');
 assert(html.includes('const section5F='+JSON.stringify(s)+';'));
 assert(html.includes('const elevatorCore='+JSON.stringify(e)+';'));
});
