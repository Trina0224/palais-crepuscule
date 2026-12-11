import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';
import {makeWalk5F,walk5FConfig} from '../src/walk-5f.mjs';
import {bathFitC01,buildBathFitC01} from '../src/bath-fit-c01-5f.mjs';
import {buildSharedGuest5F,makeSharedGuest5F} from '../src/shared-guest-5f.mjs';
import {makeLobbyC01} from '../src/lobby-c01-5f.mjs';
import {makeWalkC02} from '../src/walk-c02-5f.mjs';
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
 return {trial,makeLobbyC01,buildSharedGuest5F,makeSharedGuest5F,buildBathFitC01,bathFitC01,bathStudy5F,buildBathStudy5F,buildBathC02,buildRoomFitC02,makeWalkC02,makeWalk5F,walk5FConfig,section5F,eastFacade,legacyWingCBlock,buildConnected5F,elevatorCore,levels,helpers:{box,mesh,mat}};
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

const makeWalkBath=()=>{
 const instance=makeBase(),bath=B.buildBathC02(T,s,instance);
 const furnishings=B.buildRoomFitC02(T,s,bath);
 return {instance,bath,furnishings,build:()=>B.makeWalkC02(T,bath,s,walk5FConfig)};
};
function travel(world,p,...waypoints){
 for(const [x,z] of waypoints){
  const n=Math.max(1,Math.ceil(Math.hypot(x-p.x,z-p.z)/.17)),dx=(x-p.x)/n,dz=(z-p.z)/n;
  for(let i=0;i<n;i++){p=world.step(p,dx,dz);assert(world.allowed(p.x,p.z));}
  close(p.x,x);close(p.z,z);
 }
 return p;
}
test('actual rendered C-02 walk travels through both doors, both bedside aisles and back',()=>{
 assert.equal(B.makeWalkC02.toString(),makeWalkC02.toString());
 const setup=makeWalkBath(),world=setup.build();
 assert.equal(walk5FConfig.radius,.26);
 let p=travel(world,world.spawn,[17.22,12.25],[17.22,14.90],[15.36,14.90],[15.36,18.30],[15.36,14.90],[17.22,14.90]);
 p=travel(world,p,[17.22,18.4],[17.22,16.21],[20.83,16.21],[20.83,18.40],[20.83,16.21],[17.22,16.21],[17.22,12.25],[12.15,12.25]);
 close(p.x,12.15);close(p.z,12.25);
 assert(!world.allowed(14.12,18.35),'sealed reserve is physically blocked');
 assert(!world.allowed(19.10,17.8),'cannot walk through bed');
 assert(!world.allowed(17.8,9.55)&&!world.allowed(21.47,17.4)&&!world.allowed(18.1,19.20),'room shell/virtual edge boundaries');
 assert(!world.allowed(12.15,10.75)&&!world.allowed(12.15,15),'corridor is only the verified C-02 doorway stub');
 for(const a of B.elevatorCore.shafts)assert(!world.allowed(a.center,a.front-1),'shaft never enterable');
 assert(B.makeWalk5F(T,trial,s,B.elevatorCore,walk5FConfig).allowed(17.5,2.75),'original walking mode still serves C-01');
});
test('the physical bath plug and displaced new bed stop real movement, overlays do not count',()=>{
 const a=makeWalkBath(),start=[17.22,12.25],junction=[17.22,14.90];
 const probe=new T.Mesh(new T.BoxGeometry(.18,2.18,1.30));probe.position.set(16.35,y+1.09,14.90);
 probe.userData.bathC02='guest route';a.bath.add(probe);
 let world=a.build();travel(world,world.spawn,start,junction,[15.36,14.90]);
 probe.userData.bathC02='wall';world=a.build();
 let p=travel(world,world.spawn,start,junction);p=world.step(p,-2.55,0);
 assert(p.x>=16.7&&p.x<17.22&&!world.allowed(16.34,14.90),'true plug must stop the square body outside the opening');
 probe.removeFromParent();const bed=a.furnishings.children.find(o=>o.name==='king bed');
 bed.position.x=-1.12;world=a.build();p=travel(world,world.spawn,start,junction);
 p=world.step(p,0,3);assert(p.z<16.70&&!world.allowed(17.22,17.6),'displaced bed must block walking, not only a guide');
});
test('no real same-level room slab refuses to start, even under a fake floor or a raised slab',()=>{
 const a=makeWalkBath();gather(a.instance,o=>o.userData.pilot==='slab').forEach(o=>o.removeFromParent());
 const fake=new T.Mesh(new T.BoxGeometry(15,.24,15));
 fake.position.set(17,y-.12,14);fake.userData.bathC02='finish';a.bath.add(fake);
 assert.throws(a.build,/real slab support/);
 fake.userData.pilot='slab';fake.position.y+=.25;assert.throws(a.build,/real slab support/);
 fake.position.y-=.25;fake.rotation.y=.2;assert.throws(a.build,/real slab support/);
});

test('single native 5F C-02 stage connects the original lobby to the furnished room and reverses without shaft access',()=>{
 const a=makeWalkBath(),c=B.elevatorCore,r=s.rooms[1],world=B.makeWalkC02(T,a.bath,s,walk5FConfig,c);
 a.bath.updateMatrixWorld(true);
 assert.equal(a.bath.children.filter(o=>o===a.instance).length,1);
 const slabs=gather(a.bath,o=>(o.userData.core??o.userData.pilot)==='slab');
 assert.equal(slabs.length,9);
 const boxes=slabs.map(box);
 assert(!boxes.some((a,i)=>boxes.slice(i+1).some(b=>['x','z'].every(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])>1e-5))),'slab union has only disjoint authored pieces (mesh seam tolerance 10 µm)');
 const area=boxes.reduce((q,b)=>q+(b.max.x-b.min.x)*(b.max.z-b.min.z),0);close(area,391.2);
 const boundaries=[-7.90,12.85];
 for(let i=0;i<=320;i++)for(let j=0;j<=12;j++)
  close(hits(slabs,11.55+1.2*j/12,y+.25,boundaries[0]+(boundaries[1]-boundaries[0])*i/320,0,-1,.4)[0]?.point.y,y);
 for(const shaft of c.shafts)for(const x of [shaft.west+.05,shaft.center,shaft.east-.05])for(const z of [shaft.north+.05,shaft.front-.15]){
  assert.equal(hits(slabs,x,y+.25,z,0,-1,.4).length,0);assert(!world.allowed(x,z));
 }
 assert.deepEqual(world.spawn,{x:12.15,z:-7.45});
 let reverse=world.step(world.spawn,0,-3);assert(reverse.z>=-7.64-1e-5);
 assert(reverse.z-c.shafts[0].front>2);
 let p=travel(world,world.spawn,[12.15,-6.55],[12.15,-2.6],[12.15,.40],[12.15,r.door],[17.22,r.door],[17.22,14.90],[15.36,14.90],[17.22,14.90],[17.22,r.door],[12.15,r.door],[12.15,-7.45]);
 close(p.x,12.15);close(p.z,-7.45);
 assert(!world.allowed(13.6,2.75),'does not open C-01 from shared corridor in C-02-only mode');
 const independent=a.build();assert.deepEqual(independent.spawn,{x:12.15,z:12.25});assert(!independent.allowed(12.15,0));
 const old=B.makeWalk5F(T,trial,s,c,walk5FConfig);assert(old.allowed(16,2.75)&&old.allowed(16,12.25));
});

test('lobby guard rejects a duplicate slab, inserted shaft plug, shared-wall overlay and true support removal',()=>{
 const a=makeWalkBath(),c=B.elevatorCore,make=()=>B.makeWalkC02(T,a.bath,s,walk5FConfig,c);
 const slabs=gather(a.bath,o=>(o.userData.core??o.userData.pilot)==='slab');
 const duplicate=slabs[0].clone();slabs[0].parent.add(duplicate);assert.throws(make,/disjoint slab union/);duplicate.removeFromParent();
 const fill=new T.Mesh(new T.BoxGeometry(.30,.24,.30));fill.userData.core='slab';
 fill.position.set(c.shafts[0].center,y-.12,c.shafts[0].front-.40);a.bath.add(fill);
 assert.throws(make,/shaft protection lost/);fill.removeFromParent();
 const party=gather(a.bath,o=>o.userData.pilot==='room separation').find(o=>Math.abs(o.position.z-s.rooms[1].z0)<1e-6);
 const overlay=party.clone();party.parent.add(overlay);assert.throws(make,/one physical mesh/);overlay.removeFromParent();
 const plug=new T.Mesh(new T.BoxGeometry(.20,2.10,.10));plug.position.set(12.1,y+1.05,-.5);plug.userData.bathC02='wall';a.bath.add(plug);
 assert.throws(make,/approach lacks full support or clearance/);plug.removeFromParent();
 const lobbySlab=slabs.find(o=>{
  const b=box(o);return b.min.z<-7.45&&b.max.z>-.5&&b.min.x<12.15&&b.max.x>12.15;
 });
 assert(lobbySlab);lobbySlab.removeFromParent();assert.throws(make,/approach lacks full support/);
});

test('held forward and return directions stop aligned rather than overshooting the C-02 turn',()=>{
 const t=makeWalkBath(),world=B.makeWalkC02(T,t.bath,s,walk5FConfig,B.elevatorCore);
 const advance=(p,dx,dz)=>{for(let i=0;i<12;i++)p=world.step(p,dx,dz);return p;};
 let p=advance(world.spawn,0,3);assert(p.z>=12.50&&p.z<=12.59);
 p=advance(p,3,0);assert(p.x>18&&world.allowed(p.x,p.z),'natural forward stop allows the left turn');
 p=advance(p,-3,0);assert(p.x>=11.81-1e-5&&p.x<=11.90,'room-to-corridor hold remains within return strip');
 p=advance(p,0,-3);assert(p.z<-7.50&&world.allowed(p.x,p.z),'can return without micro-alignment');
});

test('actual C-01 doorway has continuous full support, 2.10m headroom and aligned natural stop/return',()=>{
 assert.equal(B.makeLobbyC01.toString(),makeLobbyC01.toString());
 const g=B.buildBathStudy5F(T,s,opts,makeBase()),c=B.elevatorCore;
 const world=B.makeLobbyC01(T,g,s,c,walk5FConfig);
 const {supportSweep}=world;
 assert.deepEqual(world.spawn,{x:12.15,z:-7.45});
 const slabs=gather(g,o=>(o.userData.core??o.userData.pilot)==='slab');
 assert.equal(slabs.length,9);
 const b=slabs.map(box);
 close(b.reduce((a,r)=>a+(r.max.x-r.min.x)*(r.max.z-r.min.z),0),391.20);
 for(const [k,[x0,x1,z0,z1]] of supportSweep.entries()){
  close(k===0?x1-x0:z1-z0,1.20);
  for(let i=0;i<=110;i++)for(let j=0;j<=12;j++)
   close(hits(slabs,x0+(x1-x0)*i/110,y+.25,z0+(z1-z0)*j/12,0,-1,.4)[0]?.point.y,y);
 }
 const facade=gather(g,o=>['room partition','door header'].includes(o.userData.pilot));
 for(const zz of [2.15,2.75,3.35]){
  assert.equal(hits(facade,13.40,22.10,zz,1,0,.5).length,0);
  assert(hits(facade,13.40,22.30,zz,1,0,.5).length>0);
 }
 for(const zz of [1.90,3.60])assert(hits(facade,13.40,21.0,zz,1,0,.5).length>0);
 const sustained=(p,dx,dz)=>{for(let i=0;i<12;i++)p=world.step(p,dx,dz);return p;};
 let p=sustained(world.spawn,0,3);assert(p.z>=3.02&&p.z<=3.09+1e-5);
 p=sustained(p,3,0);assert(p.x>=16.48&&p.x<=16.64&&world.allowed(p.x,p.z));
 p=sustained(p,-3,0);assert(p.x>=11.81-1e-5&&p.x<=11.90);
 p=sustained(p,0,-3);assert(p.z<=-7.54&&p.z>=-7.64-1e-5);
 assert(c.shafts.every(q=>p.z-q.front>2&&!world.allowed(q.center,q.front-.25)));
 assert(!world.allowed(15.12,5.95)&&!world.allowed(17.22,12.25),'bath and C-02 remain outside this walk');
});

test('C-01 walk fails closed for a door plug, missing threshold support, shaft fill, duplicated wall or missing head',()=>{
 const g=B.buildBathStudy5F(T,s,opts,makeBase()),c=B.elevatorCore,build=()=>B.makeLobbyC01(T,g,s,c,walk5FConfig);
 const bad=new T.Mesh(new T.BoxGeometry(.15,2.15,.05));
 bad.position.set(s.roomWest,y+1.075,2.75);g.add(bad);
 assert.throws(build,/support and clearance/);
 bad.userData.bathRole='room to bath guide';assert.doesNotThrow(build);bad.removeFromParent();
 const slabs=gather(g,o=>(o.userData.core??o.userData.pilot)==='slab');
 const same=slabs[0].clone();slabs[0].parent.add(same);assert.throws(build,/disjoint native slab/);same.removeFromParent();
 const under=slabs.find(o=>box(o).containsPoint(new T.Vector3(15,y-.12,2.75)));
 const orig=under.position.y;under.position.y+=.24;assert.throws(build,/slab union|full 1.20m/);under.position.y=orig;
 const fill=new T.Mesh(new T.BoxGeometry(.25,.24,.25));
 fill.userData.core='slab';fill.position.set(c.shafts[0].center,y-.12,c.shafts[0].front-.4);
 under.parent.add(fill);under.removeFromParent();assert.throws(build,/shaft protection/);fill.parent.add(under);fill.removeFromParent();
 const wall=gather(g,o=>o.userData.pilot==='room separation').find(o=>Math.abs(o.position.z-s.rooms[1].z0)<1e-6);
 const duplicate=wall.clone();wall.parent.add(duplicate);assert.throws(build,/shared room wall/);duplicate.removeFromParent();
 const head=gather(g,o=>o.userData.pilot==='door header').find(o=>Math.abs(o.position.z-2.75)<1e-6);
 head.removeFromParent();assert.throws(build,/doorway and jambs/);
});

test('C-01 lobby-to-bath walk follows the real 1.20m opening in both directions at natural stops',()=>{
 const g=B.buildBathStudy5F(T,s,opts,makeBase()),c=B.elevatorCore;
 const w=B.makeLobbyC01(T,g,s,c,walk5FConfig,opts);
 const legacy=B.makeLobbyC01(T,g,s,c,walk5FConfig);
 assert(!legacy.allowed(15.50,5.95));
 const slabs=gather(g,o=>(o.userData.core??o.userData.pilot)==='slab');
 for(const [a,b,c,d] of w.supportSweep.slice(2)){
  for(let i=0;i<=30;i++)for(let j=0;j<=30;j++)
   close(hits(slabs,a+(b-a)*i/30,y+.25,c+(d-c)*j/30,0,-1,.4)[0]?.point.y,y);
 }
 assert(w.allowed(15.05,5.95)&&!w.allowed(14.12,8.30));
 assert(!w.allowed(17.20,12.25)&&!w.allowed(15.95,5.15));
 let p=w.spawn;
 const hold=(dx,dz)=>{for(let k=0;k<12;k++)p=w.step(p,dx,dz);assert(w.allowed(p.x,p.z));};
 hold(0,3);assert(p.z>3.00&&p.z<=3.091);
 hold(3,0);assert(p.x>17.10&&p.x<=17.191);
 hold(0,3);assert(p.z>6.11&&p.z<=6.191);
 hold(-3,0);assert(p.x<14.61&&p.x>=14.509);
 hold(3,0);assert(p.x>17.11&&p.x<=17.191);
 hold(0,-3);assert(p.z<2.50&&p.z>=2.409);
 hold(-3,0);assert(p.x<11.90&&p.x>=11.809);
 hold(0,-3);assert(p.z< -7.53&&p.z>= -7.641);
});

test('C-01 bath guard rejects a real plug, displaced furnishing, altered chase or lost substrate, not guide paint',()=>{
 const g=B.buildBathStudy5F(T,s,opts,makeBase()),c=B.elevatorCore,build=()=>B.makeLobbyC01(T,g,s,c,walk5FConfig,opts);
 const active=()=>B.makeLobbyC01(T,g,s,c,walk5FConfig);
 const plug=new T.Mesh(new T.BoxGeometry(.12,2.15,.06));
 plug.position.set(opts.east-.10,y+1.075,opts.doorZ);g.add(plug);
 assert.throws(build,/bath needs full native/);assert.doesNotThrow(active);
 plug.userData.bathRole='turn envelope';assert.doesNotThrow(build);plug.removeFromParent();
 const furniture=gather(g,o=>o.userData.pilot==='furnishing').find(o=>o.position.z<9.4);
 assert(furniture);const dz=furniture.position.z;furniture.position.z-=.40;
 assert.throws(build,/bath needs full native/);assert.doesNotThrow(active);furniture.position.z=dz;
 const chase=gather(g,o=>o.userData.bathRole==='closed chase reservation')[0];chase.visible=false;
 // Visibility is not a hole. A displacement, however, is rejected.
 assert.doesNotThrow(build);chase.position.z-=.02;assert.throws(build,/sealed chase changed/);chase.position.z+=.02;
 const slab=gather(g,o=>o.userData.pilot==='slab').find(o=>box(o).containsPoint(new T.Vector3(15.50,y-.12,5.95)));
 assert(slab);slab.removeFromParent();assert.throws(build,/original disjoint native slab union/);
});

test('the actual C-01 vanities, WC and shower fit without changing the protected slab, chase or authored doors',()=>{
 assert.equal(B.buildBathFitC01.toString(),buildBathFitC01.toString());
 assert.deepEqual(B.bathFitC01,bathFitC01);
 const g=B.buildBathStudy5F(T,s,opts,makeBase()),c=B.elevatorCore,fit=B.bathFitC01;
 const native=g.children[0], authored=[...g.children], f=B.buildBathFitC01(T,s,g,fit);
 assert.deepEqual(g.children.slice(0,-1),authored);
 assert.equal(g.children[0],native);
 assert.equal(f.children.filter(o=>o.userData.bathFitC01==='shower finish').length,1);
 g.updateMatrixWorld(true);
 const slabs=gather(g,o=>(o.userData.core??o.userData.pilot)==='slab');
 assert.equal(slabs.length,9);
 const fixed=gather(g,o=>['bath north partition','bath north jamb','bath south jamb','bath door head','closed chase reservation','room separation'].includes(o.userData.bathRole??o.userData.pilot)).map(box);
 for(const item of f.children){
  const b=box(item);
  assert(b.min.x>=13.74&&b.max.x<16.17&&b.min.z>5.03&&b.max.z<9.31);
  assert(!fixed.some(p=>contains(b,p)),'fixture intersects protection or wall: '+item.name);
  for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z])
   close(hits(slabs,x,y+.25,z,0,-1,.4)[0]?.point.y,y);
 }
 const world=B.makeLobbyC01(T,g,s,c,walk5FConfig,opts,fit);
 for(const r of fit.aisles){
  assert(r[1]-r[0]>=1.00-1e-5);
  const [a,b,c,d]=r;
  for(let i=0;i<=35;i++)for(let j=0;j<=20;j++)
   close(hits(slabs,a+(b-a)*i/35,y+.25,c+(d-c)*j/20,0,-1,.4)[0]?.point.y,y);
 }
 assert.equal(world.supportSweep.length,6);
 let p=world.spawn;
 const hold=(dx,dz)=>{for(let k=0;k<12;k++)p=world.step(p,dx,dz);assert(world.allowed(p.x,p.z));};
 hold(0,3);hold(3,0);hold(0,3);hold(-3,0);
 assert(p.x<14.61&&p.z>6.11&&p.z<6.191,'old landing stop remains in the same location');
 hold(0,3);assert(p.x<14.61&&p.z>7.14&&p.z<=7.221,'vanity front alongside counter');
 assert(p.x-.26>=fit.vanity[1]&&p.x-.26-fit.vanity[1]<.12);
 hold(3,0);assert(p.x>15.21&&p.x<15.291&&p.z<=7.22,'WC front');
 assert(fit.wc[0]-p.x-.26>=.07&&fit.wc[0]-p.x-.26<.17);
 hold(0,3);assert(p.z>=8.87&&p.z<=8.961,'inside flush shower');
 assert(p.z-.26>fit.shower[2]&&p.x+.26<=fit.shower[1]);
 assert(!world.allowed(15.9,8.80)&&!world.allowed(14.1,8.6)&&!world.allowed(15.92,7.0));
 hold(0,-3);assert(p.z<=5.79&&p.z>=5.709);
 hold(3,0);hold(0,-3);hold(-3,0);hold(0,-3);assert(p.z< -7.53&&p.z>=-7.641);
});

test('C-01 fitted fixture collision gate refuses moved hardware or missing support; finish is not structural',()=>{
 const g=B.buildBathStudy5F(T,s,opts,makeBase()),c=B.elevatorCore,fit=B.bathFitC01;
 const f=B.buildBathFitC01(T,s,g,fit), make=()=>B.makeLobbyC01(T,g,s,c,walk5FConfig,opts,fit);
 const curtain=f.children.find(o=>o.name==='shower right glass');
 const end=curtain.position.x;curtain.position.x-=.40;
 assert.throws(make,/full native support and clearance/);curtain.position.x=end;
 const cabinet=f.children.find(o=>o.name==='vanity counter');
 const prior=cabinet.position.x;cabinet.position.x+=.20;
 assert.throws(make,/full native support and clearance/);cabinet.position.x=prior;
 const head=f.children.find(o=>o.name==='shower head');
 head.position.y-=.10;assert.throws(make,/full native support and clearance/);head.position.y+=.10;
 const plug=new T.Mesh(new T.BoxGeometry(.12,2.15,.06));plug.position.set(opts.east-.10,y+1.075,opts.doorZ);g.add(plug);
 assert.throws(make,/full native support and clearance/);plug.removeFromParent();
 const slab=gather(g,o=>o.userData.pilot==='slab').find(o=>box(o).containsPoint(new T.Vector3(15.0,y-.12,8.6)));
 assert(slab);slab.removeFromParent();assert.throws(make,/original disjoint native slab union/);
});

const sharedFixture=()=>{
 const native=makeBase(),stage=B.buildSharedGuest5F(T,s,native,opts,B.bathFitC01);
 return {native,stage,run:()=>B.makeSharedGuest5F(T,stage,s,B.elevatorCore,walk5FConfig,opts,B.bathFitC01)};
};
test('both rooms walk out and back through separate doors on exactly one native 5F assembly',()=>{
 assert.equal(B.buildSharedGuest5F.toString(),buildSharedGuest5F.toString());
 assert.equal(B.makeSharedGuest5F.toString(),makeSharedGuest5F.toString());
 const {native,stage,run}=sharedFixture(),shared=run();
 assert.deepEqual(stage.children,[native,stage.userData.a,stage.userData.b]);
 assert.equal(new Set(stage.children).size,3);
 const slabs=gather(stage,o=>(o.userData.core??o.userData.pilot)==='slab');
 assert.equal(slabs.length,9);
 const boxes=slabs.map(box);close(boxes.reduce((q,b)=>q+(b.max.x-b.min.x)*(b.max.z-b.min.z),0),391.20);
 const parties=gather(stage,o=>o.userData.pilot==='room separation'&&Math.abs(o.position.z-s.rooms[1].z0)<1e-6);
 assert.equal(parties.length,1);
 assert.equal(gather(stage,o=>o.userData.bathRole==='closed chase reservation').length,1);
 assert.equal(gather(stage,o=>o.userData.bathC02==='sealed reserve').length,1);
 assert.equal(gather(stage,o=>o.userData.pilot==='furnishing').length,1);
 for(const name of ['king bed','sliding wardrobe','guest service console','C-01 shower, vanity and WC'])assert(stage.getObjectByName(name));
 for(const r of Object.values(shared.routes))for(const [a,b,c,d] of r.supportSweep)
  for(let i=0;i<=24;i++)for(let j=0;j<=12;j++)
   close(hits(slabs,a+(b-a)*i/24,y+.25,c+(d-c)*j/12,0,-1,.4)[0]?.point.y,y);
 let world=shared.routes['C-01'],p=world.spawn;
 assert(shared.canSwitch(p));
 const hold=(dx,dz)=>{for(let k=0;k<12;k++)p=world.step(p,dx,dz);assert(world.allowed(p.x,p.z));};
 hold(0,3);hold(3,0);hold(0,3);hold(-3,0);
 hold(0,3);hold(3,0);hold(0,3);assert(p.x>15.20&&p.z>=8.87);
 assert(!shared.canSwitch(p)&&!world.allowed(15.35,14.90));
 hold(0,-3);hold(3,0);hold(0,-3);hold(-3,0);hold(0,-3);
 assert(shared.canSwitch(p)&&p.z<-7.52);
 const pos=p;world=shared.routes['C-02'];assert.equal(p,pos);assert(world.allowed(p.x,p.z));
 hold(0,3);assert(p.z>12.50&&p.z<=12.591);
 hold(3,0);assert(p.x>17.48&&p.x<=17.561);
 hold(0,3);hold(-3,0);assert(p.x>15.01&&p.x<15.10&&p.z>15.16&&p.z<=15.241);
 hold(0,3);assert(p.z>18.56&&p.z<=18.651);
 assert(!shared.canSwitch(p)&&!world.allowed(15.50,5.95)&&!world.allowed(14.12,18.2));
 hold(0,-3);hold(3,0);hold(0,-3);hold(-3,0);hold(0,-3);
 assert(shared.canSwitch(p)&&p.z<-7.52);
 for(const r of Object.values(shared.routes))for(const q of B.elevatorCore.shafts)assert(!r.allowed(q.center,q.front-.25));
});
test('shared guard rejects a second structure, outside slab, either door plug, moved fixture, shared-wall or reserve change',()=>{
 const t=sharedFixture(),{stage,native,run}=t;
 const overlay=makeBase();stage.add(overlay);assert.throws(run,/exactly one native assembly/);overlay.removeFromParent();
 const slab=gather(native,o=>o.userData.pilot==='slab')[0],duplicate=slab.clone();
 stage.userData.a.add(duplicate);assert.throws(run,/no overlaid floor/);duplicate.removeFromParent();
 const parent=slab.parent;slab.removeFromParent();assert.throws(run,/exactly nine base slabs/);parent.add(slab);
 const plug=new T.Mesh(new T.BoxGeometry(.12,2.15,.05));
 plug.position.set(opts.east-.10,y+1.075,opts.doorZ);stage.userData.a.add(plug);
 assert.throws(run,/full native support and clearance/);plug.removeFromParent();
 plug.position.set(16.35,y+1.075,14.90);stage.userData.b.add(plug);
 assert.throws(run,/full support or clearance/);plug.removeFromParent();
 const counter=stage.getObjectByName('vanity counter');counter.position.x+=.39;
 assert.throws(run,/full native support and clearance/);counter.position.x-=.39;
 const wall=gather(native,o=>o.userData.pilot==='room separation'&&Math.abs(o.position.z-s.rooms[1].z0)<1e-6)[0],wp=wall.parent;
 wall.removeFromParent();assert.throws(run,/shared room wall/);wp.add(wall);
 const reserved=stage.userData.b.children.find(o=>o.userData.bathC02==='sealed reserve');
 reserved.position.z-=.30;assert.throws(run,/sealed reserve changed/);
});
