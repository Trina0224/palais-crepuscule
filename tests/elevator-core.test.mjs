import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';
import {elevatorCore as source,buildElevatorCore as renderer} from '../src/elevator-core.mjs';
const buf=await readFile(new URL('../worker.js',import.meta.url));
const worker=(await import('data:text/javascript;base64,'+buf.toString('base64'))).default;
const js=(await worker.fetch().text()).match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const region=(a,b)=>{const i=js.indexOf(a),j=js.indexOf(b,i);assert(i>=0&&j>i);return js.slice(i,j);};
const B=new Function('T',`
 const scene=new T.Scene(),mainMass=new T.Group();scene.add(mainMass);
 const m=new T.MeshBasicMaterial(),red=m,mat=()=>m;
 ${region('function mesh(','function cyl(')}
 ${js.match(/const levels=\[[^\]]+\];/)[0]}
 ${js.match(/const legacyWingCBlock=box\([^;]+;/)[0]}
 ${region('/* BEGIN GENERATED ROOM DATA */','/* END GENERATED ROOM DATA */')}
 const trial=buildElevatorCore(T,elevatorCore,section5F,levels,legacyWingCBlock,{box,mat});
 scene.updateMatrixWorld(true);trial.updateMatrixWorld(true);
 return {trial,section5F,legacyWingCBlock,buildElevatorCore,elevatorCore,levels,box,mat};
 `)(T);
const {trial,section5F:s,elevatorCore:e,legacyWingCBlock:legacy}=B;
const f=(i,tag)=>trial.children[i].children.filter(o=>o.userData.core===tag);
const hit=(objs,p,v,far)=>new T.Raycaster(new T.Vector3(...p),new T.Vector3(...v),0,far).intersectObjects(objs,false);
const box=o=>new T.Box3().setFromObject(o,true);
const close=(a,b)=>assert(Math.abs(a-b)<1e-5,`${a} != ${b}`);

test('native datums and C wing anchors originate in legacy and room models',()=>{
 assert.deepEqual(e,source);
 assert.equal(B.buildElevatorCore.toString(),renderer.toString());
 assert.deepEqual(e.floors.map(x=>x.datum),B.levels.slice(3,6));
 assert.equal(s.base,e.floors[1].datum);
 assert.equal(e.landingExit,s.landing.z1);
 assert.equal(e.guestAxis,s.landing.door);
 const bounds=box(trial),original=box(legacy);
 assert(bounds.min.x>original.min.x && bounds.max.x<original.max.x && bounds.min.z>original.min.z && bounds.max.z<original.max.z);
 assert.equal(trial.visible,false);assert.equal(trial.parent,null);
 assert.equal(trial.userData.realExteriorLink,false);
 assert.equal(trial.userData.operable,false);assert.equal(trial.userData.walkable,false);
});

test('changing an exterior datum or guest surgery anchor refuses the native trial',()=>{
 const v=[...B.levels];v[4]=21;
 assert.throws(()=>renderer(T,e,s,v,legacy,{box:B.box,mat:B.mat}),/anchor changed/);
 assert.throws(()=>renderer(T,e,{...s,landing:{...s.landing,door:10}},B.levels,legacy,{box:B.box,mat:B.mat}),/anchor changed/);
});

test('slab net areas exclude both openings at each floor; vertical clear columns do not hit geometry',()=>{
 const {west,east,north,south}=e.footprint;
 const solid=(east-west)*(south-north)-2*2.4*3.5;
 for(let j=0;j<3;j++){
  const slabs=f(j,'slab');
  close(slabs.reduce((r,o)=>{const sz=box(o).getSize(new T.Vector3());return r+sz.x*sz.z;},0),solid);
  for(const h of e.shafts){
   close(h.east-h.west,2.4);close(h.front-h.north,3.5);
   for(const x of [h.west+.035,h.center,h.east-.035])
    for(const z of [h.north+.035,(h.north+h.front)/2,h.front-e.thresholdDepth-.035]){
     assert.equal(hit(slabs,[x,e.floors[j].datum+.1,z],[0,-1,0],.5).length,0);
     const meshes=[];trial.traverse(o=>{if(o.isMesh)meshes.push(o);});
     assert.equal(hit(meshes,[x,28,z],[0,-1,0],14).length,0);
    }
  }
 }
});

test('landing is continuously supported at 1.2 m width through routes and both threshold approaches',()=>{
 for(let j=0;j<3;j++){
  const y=e.floors[j].datum,slab=f(j,'slab'),norm=[0,-1,0];
  for(const r of f(j,'route')){
   close(r.geometry.parameters.depth,1.2);
   for(let t=-.49;t<=.49;t+=.049)
    for(const transverse of [-.59,0,.59]){
     const point=new T.Vector3(t*r.geometry.parameters.width,.1,transverse);
     r.localToWorld(point);
     assert(hit(slab,[point.x,y+.15,point.z],norm,.4).length>0);
    }
  }
  for(const x of [e.guestAxis-.59,e.guestAxis,e.guestAxis+.59]){
   assert(hit(slab,[x,y+.15,e.landingExit],norm,.4).length);
   assert(hit(slab,[x,y+.15,e.footprint.south-.001],norm,.4).length);
  }
 }
});

test('each frame has real 1.50 × 2.30 opening, flush non-bridging sill and solid jamb/header',()=>{
 for(let j=0;j<3;j++)for(const h of e.shafts){
  const y=e.floors[j].datum,front=h.front;
  const every=tag=>f(j,tag).filter(o=>o.userData.shaft===h.id);
  const door=[...every('header'),...every('jamb')];
  const sill=every('sill')[0],b=box(sill);
  close(b.max.y,y);close(front-b.min.z,.12);close(b.max.x-b.min.x,1.5);
  for(const pos of [[-.73,.06],[.73,2.28],[0,1.14]])assert.equal(hit(door,[h.center+pos[0],y+pos[1],front+.34],[0,0,-1],.6).length,0);
  for(const pos of [[-.81,1],[.81,1],[0,2.34]])assert(hit(door,[h.center+pos[0],y+pos[1],front+.34],[0,0,-1],.6).length);
  assert(hit([sill],[h.center,y+.1,front-.06],[0,-1,0],.3).length);
  assert.equal(hit([sill],[h.center,y+.1,front-.2],[0,-1,0],.3).length,0);
 }
});
