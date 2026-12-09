import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';
import {makeWalk5F,walk5FConfig} from '../src/walk-5f.mjs';
import {bathStudy5F,buildBathStudy5F} from '../src/bath-study-5f.mjs';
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
 const trial=buildConnected5F(T,section5F,elevatorCore,eastFacade,levels,legacyWingCBlock,{box,mesh,mat});
 scene.updateMatrixWorld(true);trial.updateMatrixWorld(true);
 return {trial,bathStudy5F,buildBathStudy5F,makeWalk5F,walk5FConfig,section5F,eastFacade,legacyWingCBlock,buildConnected5F,elevatorCore,levels,helpers:{box,mesh,mat}};
 `)(T);
const {trial,section5F:s,eastFacade}=B;

const y=s.base, opts=bathStudy5F, w=opts.routeWidth/2;
const makeBase=()=>B.buildConnected5F(T,s,B.elevatorCore,eastFacade,B.levels,B.legacyWingCBlock,B.helpers);
const alternative=makeBase(), study=B.buildBathStudy5F(T,s,B.bathStudy5F,alternative);
study.updateMatrixWorld(true);trial.updateMatrixWorld(true);
const box=o=>new T.Box3().setFromObject(o,true);
const gather=(root,pick)=>{const a=[];root.traverse(o=>{if(o.isMesh&&pick(o))a.push(o);});return a;};
const body=(x0,x1,z0,z1)=>new T.Box3(new T.Vector3(x0,y+.075,z0),new T.Vector3(x1,y+2.10,z1));
const contains=(a,b)=>Math.min(a.max.x,b.max.x)>Math.max(a.min.x,b.min.x)+1e-7&&Math.min(a.max.y,b.max.y)>Math.max(a.min.y,b.min.y)+1e-7&&Math.min(a.max.z,b.max.z)>Math.max(a.min.z,b.min.z)+1e-7;
const raw=study.userData.route, sweeps=raw.slice(1).map(([x,z],i)=>{const [u,v]=raw[i];return body(Math.min(x,u)-w,Math.max(x,u)+w,Math.min(z,v)-w,Math.max(z,v)+w);});
const obstacles=gather(study,o=>!/(route|interface|slab|floor|guide|envelope|sill)/.test(o.userData.bathRole??o.userData.pilot??o.userData.core??'')).map(box);
const slabs=gather(study,o=>(o.userData.pilot??o.userData.core)==='slab');
const wallParts=gather(study,o=>/^bath (north partition|north jamb|south jamb|door head)$/.test(o.userData.bathRole??''));
const ray=new T.Raycaster();
function hits(objects,x,Y,z,dx,dy,far){ray.set(new T.Vector3(x,Y,z),new T.Vector3(dx,dy,0));ray.far=far;return ray.intersectObjects(objects,false);}
test('the isolated bath uses the exact native 5F datum and leaves the walking specimen untouched',()=>{
 assert.equal(B.buildBathStudy5F.toString(),buildBathStudy5F.toString());assert.deepEqual(B.bathStudy5F,bathStudy5F);
 assert.equal(study.visible,false);assert.equal(study.userData.walkable,false);
 assert.equal(study.userData.room,'5F-C-01');assert.equal(study.userData.datum,20);
 assert.equal(trial.parent,null);assert(!gather(trial,o=>!!o.userData.bathRole).length);
 assert(gather(trial,o=>o.userData.pilot==='route').every(o=>o.visible));
 const walk=B.makeWalk5F(T,trial,s,B.elevatorCore,walk5FConfig);
 assert(s.rooms.every(r=>walk.allowed(17.5,r.door)));
});
test('full 1.00 m swept room-to-bath route is collision-free and slab-supported',()=>{
 for(const b of sweeps){
  assert(!obstacles.some(a=>contains(a,b)),'route intersects a real obstruction');
  for(let i=0;i<=16;i++)for(let j=0;j<=16;j++){
   const x=b.min.x+(b.max.x-b.min.x)*i/16,z=b.min.z+(b.max.z-b.min.z)*j/16;
   assert.equal(hits(slabs,x,y+.25,z,0,-1,.4)[0]?.point.y.toFixed(4),'20.0000');
  }
 }
 const extra=body(opts.east-.12,opts.east,opts.doorZ-.1,opts.doorZ+.1);
 assert(sweeps.some(b=>contains(b,extra)),'a plugged opening must fail the sweep');
});
test('the bathroom doorway is an actual 1.20 by 2.15 m void with jambs and header',()=>{
 assert.equal(wallParts.length,4);
 const inside=(z,Y)=>hits(wallParts,opts.east+.3,Y,z,-1,0,.60).length;
 for(const z of [opts.doorZ-.595,opts.doorZ,opts.doorZ+.595])assert.equal(inside(z,y+2.14),0);
 assert(inside(opts.doorZ-.61,y+1.2)>0&&inside(opts.doorZ+.61,y+1.2)>0);
 assert(inside(opts.doorZ,y+2.16)>0);
});
test('closed chase reservation stays within bathroom and does not cut the native floor',()=>{
 const obj=gather(study,o=>o.userData.bathRole==='closed chase reservation')[0],b=box(obj);
 assert(Math.abs(b.max.x-b.min.x-.70)<1e-6&&Math.abs(b.max.z-b.min.z-1.40)<1e-6);
 assert(b.min.y>y&&b.max.x<opts.east-opts.wall&&b.max.z<study.userData.south);
 for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z]){
  assert.equal(hits(slabs,x,y+.25,z,0,-1,.4)[0]?.point.y.toFixed(4),'20.0000');
 }
 assert(!sweeps.some(a=>contains(a,b)));
});
