import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';
import {section5F as source,buildExteriorSection5F as renderer} from '../src/exterior-section-5f.mjs';
const buf=await readFile(new URL('../worker.js',import.meta.url));
const js=(await (await (await import('data:text/javascript;base64,'+buf.toString('base64'))).default.fetch()).text()).match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const region=(a,b)=>{let i=js.indexOf(a),j=js.indexOf(b,i);assert(i>=0&&j>i);return js.slice(i,j);};
const B=new Function('T',`
 const scene=new T.Scene(),exterior=new T.Group(),mainMass=new T.Group();
 scene.add(exterior,mainMass);
 const m=new T.MeshBasicMaterial(),glass=m,dark=m,cream=m,red=m,mat=()=>m;
 ${region('function mesh(','function cyl(')}
 ${region('function windowArch','// Procedural fine')}
 ${js.match(/const levels=\[[^\]]+\];/)[0]}
 ${js.match(/const legacyWingCBlock=box\([^;]+;/)[0]}
 ${region('function facade(','function wingFace(')}
 ${js.match(/const eastFacade=facade\([^;]+;/)[0]}
 ${region('/* BEGIN GENERATED ROOM DATA */','/* END GENERATED ROOM DATA */')}
 const trial=buildExteriorSection5F(T,section5F,eastFacade,legacyWingCBlock,{box,mesh,mat});
 scene.updateMatrixWorld(true);trial.updateMatrixWorld(true);
 return {trial,section5F,eastFacade,legacyWingCBlock,buildExteriorSection5F};
 `)(T);
const {trial,section5F:s,eastFacade}=B;
const object=t=>trial.children.find(o=>o.userData.pilot===t);
const bounds=o=>new T.Box3().setFromObject(o,true);
const ray=new T.Raycaster();
const hits=(o,p,d,far)=>{ray.set(new T.Vector3(...p),new T.Vector3(...d));ray.far=far;return ray.intersectObjects(Array.isArray(o)?o:[o],false);};
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);

test('cutaway uses its source module, original exterior footprint and independent visibility',()=>{
 assert.deepEqual(s,source);
 assert.equal(B.buildExteriorSection5F.toString(),renderer.toString());
 assert.equal(trial.visible,false);
 assert.equal(trial.parent,null);
 assert.equal(B.legacyWingCBlock.visible,true);
 const slab=bounds(object('slab')),legacy=bounds(B.legacyWingCBlock);
 for(const k of ['x','z']){close(slab.min[k],legacy.min[k]);close(slab.max[k],legacy.max[k]);}
 close(slab.max.y,20);
 assert.deepEqual(s.rooms.map(r=>+((s.roomEast-s.roomWest)*(r.z1-r.z0)).toFixed(1)),[72,79.6]);
});

test('all nine east openings follow real arch profiles and keep solid piers and sills',()=>{
 const pane=object('east-shell'),origin=eastFacade.children.filter(o=>o.isGroup&&o.position.y>=s.base&&o.position.y<s.top);
 assert.equal(origin.length,9);
 for(const [i,v] of trial.userData.windows.entries()){
  assert.deepEqual(v,origin[i].getWorldPosition(new T.Vector3()).toArray());
  const [x,y,z]=v;
  close(x,22.15);close(y,20.65);
  for(const [dy,dz] of [[.15,0],[1.5,.50],[2.48,0]])assert.equal(hits(pane,[23,y+dy,z+dz],[-1,0,0],2).length,0);
  for(const [dy,dz] of [[-.22,0],[1.5,1.08],[2.85,.74],[3.1,0]])assert(hits(pane,[23,y+dy,z+dz],[-1,0,0],2).length>0);
  assert(hits(B.legacyWingCBlock,[23,y+1.5,z],[-1,0,0],2).length>0,'production legacy face must stay intact');
 }
 assert.deepEqual(s.rooms.map(r=>trial.userData.windows.filter(([,y,z])=>z-.85>r.z0+s.partition/2&&z+.85<r.z1-s.partition/2).length),[2,3]);
});

test('room doors have continuous supported 1.2 m routes with gaps and height controls',()=>{
 const tags=['room partition','room separation','landing wall','furnishing','door header'];
 const blockers=trial.children.filter(o=>tags.includes(o.userData.pilot));
 const b=blockers.map(o=>bounds(o)),floor=object('slab');
 for(const path of s.routes)for(let i=1;i<path.length;i++){
  const [x0,z0]=path[i-1],[x1,z1]=path[i];
  const steps=Math.ceil(Math.hypot(x1-x0,z1-z0)/.075);
  for(let j=0;j<=steps;j++){
   const x=x0+(x1-x0)*j/steps,z=z0+(z1-z0)*j/steps;
   for(let k=0;k<9;k++){
    const rad=k===8?0:s.routeWidth/2,a=k*Math.PI/4;
    const aX=x+rad*Math.cos(a),aZ=z+rad*Math.sin(a);
    close(hits(floor,[aX,20.4,aZ],[0,-1,0],1)[0]?.point.y,20);
    for(const y of [20.22,21.2,22.15])assert(b.every(q=>!q.containsPoint(new T.Vector3(aX,y,aZ))));
   }
  }
 }
 for(const {door} of s.rooms){
  const xs=s.roomWest-.35;
  for(const z of [door-.6,door,door+.6])assert.equal(hits(blockers,[xs,22.15,z],[1,0,0],.6).length,0);
  assert(hits(blockers,[xs,22.3,door],[1,0,0],.6).length>0);
  assert(hits(blockers,[xs,21.2,door+1],[1,0,0],.6).length>0);
 }
});
