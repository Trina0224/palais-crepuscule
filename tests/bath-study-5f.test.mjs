import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';
import {makeWalk5F,walk5FConfig} from '../src/walk-5f.mjs';
import {buildRoomFitC02} from '../src/room-fit-c02-5f.mjs';
import {buildBathC02} from '../src/bath-c02-5f.mjs';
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
 return {trial,bathStudy5F,buildBathStudy5F,buildBathC02,buildRoomFitC02,makeWalk5F,walk5FConfig,section5F,eastFacade,legacyWingCBlock,buildConnected5F,elevatorCore,levels,helpers:{box,mesh,mat}};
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

const close=(a,b)=>assert(Math.abs(a-b)<1e-5,`${a} != ${b}`);
const rectBox=(r,lo=y+.055,hi=y+2.15)=>new T.Box3(new T.Vector3(r[0],lo,r[2]),new T.Vector3(r[1],hi,r[3]));
test('isolated C-02 path through both actual doors reaches supported turning and wet-room use areas',()=>{
 assert.equal(B.buildBathC02.toString(),buildBathC02.toString());
 const copy=makeBase(),c=B.buildBathC02(T,s,copy);c.updateMatrixWorld(true);
 const {sweep,turn,showerApproach,showerUse,toiletFront,vanityFront,door,reserve}=c.userData;
 const bathParts=gather(c,o=>!!o.userData.bathC02);
 const bw=gather(c,o=>['jamb','lintel','wall'].includes(o.userData.bathC02));
 const occupants=gather(c,o=>!!(o.userData.bathC02??o.userData.pilot??o.userData.core)&&
  !/route|use area|finish|slab|floor|sill|interface/.test(o.userData.bathC02??o.userData.pilot??o.userData.core));
 const support=gather(c,o=>(o.userData.core??o.userData.pilot)==='slab');
 const blockers=r=>occupants.filter(o=>contains(rectBox(r),box(o)));
 assert(!c.visible&&!c.userData.walkable&&!c.userData.operable&&copy!==trial&&copy!==alternative);
 close(c.userData.datum,20);close(c.userData.routeWidth,1.20);
 close(turn[1]-turn[0],1.20);close(turn[3]-turn[2],1.20);
 close(door.south-door.north,1.30);close(door.head,2.20);
 close(showerUse[1]-showerUse[0],1.20);close(showerUse[3]-showerUse[2],1.20);
 for(const [i,s] of sweep.entries())close(i===1?s[1]-s[0]:s[3]-s[2],1.2);
 for(const [u,v,a,b] of [...sweep,turn,showerApproach,showerUse,toiletFront,vanityFront]){
  const blocks=blockers([u,v,a,b]);assert.deepEqual(blocks.map(o=>o.userData.bathC02??o.userData.pilot??o.userData.core),[]);
  for(let i=0;i<=20;i++)for(let j=0;j<=20;j++)close(hits(support,u+(v-u)*i/20,y+.25,a+(b-a)*j/20,0,-1,.4)[0]?.point.y,y);
 }
 assert(contains(rectBox(sweep.at(-1)),rectBox(turn)));
 assert(contains(rectBox(turn),rectBox(showerApproach))&&contains(rectBox(showerApproach),rectBox(showerUse)));
 assert(contains(rectBox(turn),rectBox(vanityFront))&&contains(rectBox(showerApproach),rectBox(toiletFront)));
 const first=s.rooms.find(o=>o.id==='5F-C-01'),room=s.rooms.find(o=>o.id==='5F-C-02');
 assert(bathParts.every(o=>box(o).min.z>first.z1),'new C-02 geometry must not enter C-01');
 const roomParts=gather(copy,o=>['room partition','door header'].includes(o.userData.pilot));
 const guestRay=(z,h)=>hits(roomParts,s.roomWest-.50,y+h,z,1,0,1).length;
 for(const z of [room.door-.79,room.door,room.door+.79])assert.equal(guestRay(z,2.19),0);
 assert(guestRay(room.door-.81,1.2)&&guestRay(room.door+.81,1.2)&&guestRay(room.door,2.21));
 const bathRay=(z,h)=>hits(bw,door.east+.38,y+h,z,-1,0,.63).length;
 for(const z of [door.north+.01,(door.north+door.south)/2,door.south-.01])assert.equal(bathRay(z,2.19),0);
 assert(bathRay(door.north-.01,1.2)&&bathRay(door.south+.01,1.2)&&bathRay((door.north+door.south)/2,2.21));
 const reserveBox=box(bathParts.find(o=>o.userData.bathC02==='sealed reserve'));
 close(reserveBox.max.x-reserveBox.min.x,.65);close(reserveBox.max.z-reserveBox.min.z,1.1);
 assert(reserveBox.min.y>y);const [r0,r1,z0,z1]=reserve;
 for(let i=0;i<=12;i++)for(let j=0;j<=12;j++)close(hits(support,r0+(r1-r0)*i/12,y+.25,z0+(z1-z0)*j/12,0,-1,.4)[0]?.point.y,y);
 for(const a of B.elevatorCore.shafts)assert.equal(hits(support,a.center,y+.25,a.front-.3,0,-1,.4).length,0);
 const plug=new T.Mesh(new T.BoxGeometry(.18,2.18,1.28));plug.position.set((door.east+door.west)/2,y+1.09,(door.north+door.south)/2);c.add(plug);
 occupants.push(plug);c.updateMatrixWorld(true);assert(blockers(sweep.at(-1)).includes(plug),'real plugged door must fail');
 const plates=support.filter(o=>o.userData.pilot==='slab');for(const o of plates)o.removeFromParent();
 assert.equal(hits(support.filter(o=>!plates.includes(o)),15.36,y+.25,14.90,0,-1,.4).length,0,'no support without real slab');
 assert.equal(study.userData.room,'5F-C-01');
 assert(!gather(trial,o=>!!o.userData.bathC02).length);
 assert(B.makeWalk5F(T,trial,s,B.elevatorCore,walk5FConfig).allowed(17.5,room.door));
});

test('furnished C-02 is reachable at both bedsides and keeps all prior verified bath/support envelopes',()=>{
 assert.equal(B.buildRoomFitC02.toString(),buildRoomFitC02.toString());
 const isolated=makeBase(),bath=B.buildBathC02(T,s,isolated);
 const priorBath=gather(bath,o=>!!o.userData.bathC02).map(o=>({role:o.userData.bathC02,mesh:o,before:box(o)}));
 const f=B.buildRoomFitC02(T,s,bath);bath.updateMatrixWorld(true);
 const {sweeps,usage}=f.userData;const [northIn,northAisle,westBed,foot,eastBed]=sweeps;
 assert(!bath.visible&&!f.userData.walkable&&!bath.userData.walkable&&!bath.userData.operable);
 assert.equal(gather(isolated,o=>o.userData.pilot==='furnishing').length,1,'private fit replaces only C-02 placeholder');
 assert.equal(gather(trial,o=>o.userData.pilot==='furnishing').length,2,'normal walk keeps existing original models');
 assert(!gather(trial,o=>!!o.userData.roomFitC02).length);
 for(const o of priorBath)assert.deepEqual(box(o.mesh),o.before,o.role+' changed unexpectedly');
 const solids=gather(f,o=>o.userData.roomFitC02==='solid'),beds=f.children.find(o=>o.name==='king bed');
 assert.equal(solids.length,16);assert(beds);
 assert(gather(beds,o=>true).some(m=>{
  const z=box(m).getSize(new T.Vector3());return Math.abs(z.x-1.8)<1e-5&&Math.abs(z.z-2.0)<1e-5;
 }));
 const bT=box(beds);assert(bT.min.x>westBed[1]&&bT.max.x<eastBed[0]&&bT.min.z>foot[3]);
 const closets=f.children.find(o=>o.name==='sliding wardrobe'), closet=box(closets).getSize(new T.Vector3());
 close(closet.x,2.05);close(closet.y,2.128);close(closet.z,.58);
 const setup=f.children.filter(o=>o.isGroup).map(o=>box(o));
 assert(setup.every((p,i)=>setup.every((q,j)=>i===j||!contains(p,q))));
 const {sweep,turn,showerApproach,showerUse,toiletFront,vanityFront,reserve}=bath.userData;
 const saved=[...sweep,turn,showerApproach,showerUse,toiletFront,vanityFront];
 const support=gather(isolated,o=>(o.userData.core??o.userData.pilot)==='slab');
 const fixed=gather(bath,o=>!!(o.userData.bathC02??o.userData.pilot??o.userData.core)&&
  !/route|use area|finish|slab|floor|sill|interface/.test(o.userData.bathC02??o.userData.pilot??o.userData.core));
 const blockers=r=>[...fixed,...solids].filter(o=>contains(rectBox(r),box(o)));
 for(const p of solids){
  const b=box(p);
  assert(b.min.x>=13.74&&b.max.x<21.65&&b.min.z>9.49&&b.max.z<19.26);
  assert(!fixed.some(o=>contains(b,box(o))),'new furniture crosses existing bath or room shell');
  assert(!contains(b,rectBox(reserve)),'new furniture intrudes on sealed reserve');
  for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z])close(hits(support,x,y+.25,z,0,-1,.4)[0]?.point.y,y);
 }
 for(const r of [...sweeps,...Object.values(usage),...saved]){
  assert.equal(blockers(r).length,0);
  for(let i=0;i<=16;i++)for(let j=0;j<=16;j++)
   close(hits(support,r[0]+(r[1]-r[0])*i/16,y+.25,r[2]+(r[3]-r[2])*j/16,0,-1,.4)[0]?.point.y,y);
 }
 for(const [i,r] of sweeps.entries())close([1,3].includes(i)?r[3]-r[2]:r[1]-r[0],1.20);
 const meet=(a,b)=>contains(rectBox(a),rectBox(b));
 assert(meet(northIn,sweep[0])&&meet(northAisle,northIn)&&Object.values(usage).every(u=>meet(u,northAisle)));
 assert(meet(westBed,sweep[1])&&meet(westBed,foot)&&meet(foot,eastBed));
 beds.position.x=-.40;bath.updateMatrixWorld(true);assert(blockers(westBed).length>0,'displaced bed must block west aisle');
 beds.position.x=0;closets.position.z=.30;bath.updateMatrixWorld(true);assert(blockers(northAisle).length>0,'displaced wardrobe must block entry');
 const sealedMesh=priorBath.find(o=>o.role==='sealed reserve').mesh,x=box(sealedMesh);
 close(hits(support,(x.min.x+x.max.x)/2,y+.25,(x.min.z+x.max.z)/2,0,-1,.4)[0]?.point.y,y);
});
