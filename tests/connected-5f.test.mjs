import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';
import {makeWalk5F,walk5FConfig} from '../src/walk-5f.mjs';
import {buildConnected5F} from '../src/connected-5f.mjs';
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
 return {trial,makeWalk5F,walk5FConfig,section5F,eastFacade,legacyWingCBlock,buildConnected5F,elevatorCore,levels,helpers:{box,mesh,mat}};
 `)(T);
const {trial,section5F:s,eastFacade}=B;
const [lift,rooms]=trial.children; const s0=B.elevatorCore;
const bounds=o=>new T.Box3().setFromObject(o,true);
const ray=new T.Raycaster();
const hits=(o,p,d,far)=>{ray.set(new T.Vector3(...p),new T.Vector3(...d));ray.far=far;return ray.intersectObjects(Array.isArray(o)?o:[o],false);};
const close=(a,b)=>assert(Math.abs(a-b)<1e-5,`${a} != ${b}`);

const meshes=[];trial.traverse(o=>{if(o.isMesh)meshes.push(o)});
const slabs=meshes.filter(o=>o.userData.core==='slab'||o.userData.pilot==='slab');
const obstructions=meshes.filter(o=>!/^(route(-joint)?|room-interface)$/.test(o.userData.pilot??o.userData.core));
test('one native datum, nine nonoverlapping slab tiles and both shaft voids',()=>{
 assert.equal(B.buildConnected5F.toString(), buildConnected5F.toString());
 assert.equal(trial.visible,false);assert.equal(trial.parent,null);
 assert.deepEqual(lift.userData.floors,[{id:'5F',datum:20}]);assert.equal(trial.userData.walkable,false);assert.equal(trial.userData.realExteriorLink,false);assert.equal(trial.userData.operable,false);
 assert.equal(slabs.length,9);
 const tiles=slabs.map(bounds);
 close(tiles.reduce((a,b)=>a+(b.max.x-b.min.x)*(b.max.z-b.min.z),0),391.2);
 for(const [i,a] of tiles.entries()){
  close(a.max.y,20);close(a.min.y,19.76);
  for(const b of tiles.slice(i+1)){
   const dx=Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x),dz=Math.min(a.max.z,b.max.z)-Math.max(a.min.z,b.min.z);
   assert(dx<=1e-6||dz<=1e-6,'tile interior overlaps');
  }
 }
 for(const h of s0.shafts)for(const z of [h.north+.05,h.front-.25]){
  assert.equal(hits(meshes,[h.center,24,z],[0,-1,0],5).length,0);
 }
});
test('full-width clear, slab-supported routes from both lift sills to two guest-room interiors',()=>{
 const x=s0.guestAxis,z=s0.hallTurn;
 const blockers=obstructions.filter(o=>!slabs.includes(o)).map(bounds);
 const confirm=(p0,p1)=>{
  const dx=p1[0]-p0[0],dz=p1[1]-p0[1],n=Math.hypot(dx,dz);
  for(let t=0;t<=Math.ceil(n/.075);t++){
   const f=t/Math.ceil(n/.075),x=p0[0]+f*dx,z=p0[1]+f*dz;
   for(let k=0;k<9;k++){
    const angle=k*Math.PI/4,rad=k===8?0:.6;
    const u=x+rad*Math.cos(angle),v=z+rad*Math.sin(angle);
    close(hits(slabs,[u,20.35,v],[0,-1,0],.8)[0]?.point.y,20);
    for(const y of [20.05,21.15,22.15])assert(!blockers.some(b=>b.containsPoint(new T.Vector3(u,y,v))),`blocked at ${[u,y,v]}`);
   }
  }
 };
 for(const a of s0.shafts){
  confirm([a.center,a.front+.62],[a.center,z]);confirm([a.center,z],[x,z]);
  for(const side of [-.59,0,.59]){
   assert.equal(hits(obstructions,[a.center+side,22.15,a.front+.6],[0,0,-1],.7).length,0);
   close(hits(obstructions,[a.center+side,20.2,a.front-.06],[0,-1,0],.4)[0]?.point.y,20);
  }
 }
 confirm([x,z],[x,s.rooms[1].door]);
 for(const room of s.rooms)confirm([x,room.door],[18,room.door]);
 for(const zz of [s0.footprint.south-.002,s0.footprint.south+.002])close(hits(slabs,[x,20.35,zz],[0,-1,0],.8)[0]?.point.y,20);
});
test('vestibule and room cuts have real openings with solid side walls and headers',()=>{
 for(const z of [trial.userData.vestibuleEntry,s.landing.z1]){
  for(const dx of [-.59,0,.59])assert.equal(hits(obstructions,[s.landing.door+dx,22.15,z-.2],[0,0,1],.4).length,0);
  assert(hits(obstructions,[s.landing.door+.89,21.1,z-.2],[0,0,1],.4).length);
  assert(hits(obstructions,[s.landing.door,22.3,z-.2],[0,0,1],.4).length);
 }
 const z=trial.userData.vestibuleEntry;
 assert(hits(obstructions,[s.landing.door,22.3,z-.2],[0,0,1],.4).length);
 for(const room of s.rooms){
  assert.equal(hits(obstructions,[s.roomWest-.35,22.15,room.door],[1,0,0],.6).length,0);
  assert(hits(obstructions,[s.roomWest-.35,22.3,room.door],[1,0,0],.6).length);
 }
});
test('retains nine original arches and does not cut the legacy exterior',()=>{
 const pane=rooms.children.find(o=>o.userData.pilot==='east-shell');
 const w=rooms.userData.windows;
 assert.equal(w.length,9);
 assert.deepEqual(s.rooms.map(r=>w.filter(([,y,z])=>z-.85>r.z0+s.partition/2&&z+.85<r.z1-s.partition/2).length),[2,3]);
 for(const [x,y,z] of w){
  assert.equal(hits(pane,[23,y+1.5,z],[-1,0,0],2).length,0);
  assert(hits(B.legacyWingCBlock,[23,y+1.5,z],[-1,0,0],2).length);
 }
});
test('rejects a lift cross-route moved into the vestibule',()=>{
 const e={...s0,hallTurn:-6.75};
 assert.throws(()=>B.buildConnected5F(T,s,e,eastFacade,B.levels,B.legacyWingCBlock,B.helpers),/no longer clears/);
});
const walk=()=>B.makeWalk5F(T,trial,s,s0,B.walk5FConfig);
const move=(w,p,x,z,n=1)=>{for(let i=0;i<n;i++)p=w.step(p,x,z);return p;};
test('embedded walking module and constants match sources',()=>{
 assert.equal(B.makeWalk5F.toString(),makeWalk5F.toString());
 assert.deepEqual(B.walk5FConfig,walk5FConfig);
});
test('player moves continuously from lobby through both guest room door openings',()=>{
 const w=walk();
 for(const room of s.rooms){
  const p=move(w,w.spawn,0,.1,Math.round((room.door-w.spawn.z)*10));
  assert(Math.abs(p.z-room.door)<.051);
  const q=move(w,p,.12,0,45);assert(q.x>17&&w.allowed(q.x,q.z));
  const back=move(w,q,-.12,0,45);assert(Math.abs(back.x-w.spawn.x)<1e-6);
 }
});
test('jambs block next to each opening, and wall slides remain supported',()=>{
 const w=walk();
 for(const room of s.rooms){
  const p={x:12.15,z:room.door-1};
  assert(w.allowed(p.x,p.z));
  const q=move(w,p,20,0,7);assert(q.x<=s.roomWest-s.partition/2-B.walk5FConfig.radius+1e-6);
  const slide=move(w,q,.12,.12,2);assert(slide.z>q.z&&w.allowed(slide.x,slide.z));
 }
 const q=move(w,{x:11.1,z:-7.45},0,3,3);
 assert(q.z<-.26+trial.userData.vestibuleEntry);
});
test('both elevator holes and all outer boundaries reject large movements',()=>{
 const w=walk();
 for(const h of s0.shafts){
  const q=move(w,{x:h.center,z:s0.hallTurn},0,-100,5);
  assert(q.z>=h.front+B.walk5FConfig.radius-1e-6);
  assert(!w.allowed(h.center,h.front-.25));
 }
 for(const [a,b] of [[200,0],[-200,0],[0,200],[0,-200]]){
  const q=move(w,w.spawn,a,b,30);assert(w.allowed(q.x,q.z));
  assert(q.x>=s.west+B.walk5FConfig.radius&&q.x<=s.east-B.walk5FConfig.radius&&q.z>=s.north+B.walk5FConfig.radius&&q.z<=s.south-B.walk5FConfig.radius);
 }
});
test('physical slab loss rejects the room without teleporting or trusting guide graphics',()=>{
 const adjacent=slabs.find(o=>{const b=bounds(o);return b.min.z<=1&&b.max.z>=18;});assert(adjacent);
 const original=adjacent.position.y;adjacent.position.y-=5;
 try{const w=walk();assert(!w.allowed(18,s.rooms[0].door));assert(w.allowed(w.spawn.x,w.spawn.z));}
 finally{adjacent.position.y=original;trial.updateMatrixWorld(true);}
});
test('invalid input cannot produce a bad pose',()=>{
 const w=walk();assert.deepEqual(w.step(w.spawn,Infinity,NaN),w.spawn);
 assert.deepEqual(w.step({x:999,z:999},0,0),w.spawn);
});
