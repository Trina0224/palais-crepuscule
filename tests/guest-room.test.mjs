import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';
import {room5F as expected,roomSecond5F as expectedSecond,roomCorridor5F as expectedCorridor,roomCoreApproach5F as expectedApproach} from '../src/guest-room-5f.mjs';

const source=await readFile(new URL('../worker.js',import.meta.url),'utf8');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
const script=(await (await worker.fetch(new Request('https://preview.example/'))).text()).match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const region=(a,b)=>{const i=script.indexOf(a),j=script.indexOf(b,i);assert(i>=0&&j>i);return script.slice(i,j);};
const center=script.match(/CX=(-?[\d.]+),CZ=(-?[\d.]+);/);
const F=new Function('T','CX','CZ',`
 const material=new T.MeshBasicMaterial(),cream=material;
 const mat=()=>material,scene=new T.Scene();
 const mesh=(geometry,material,x,y,z,parent)=>{const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;};
 const box=(w,h,d,m,x,y,z,g)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,g);
 ${region('const cap=new','slab(cap,')}
 ${region('/* v0.14 schematic','function labelSprite')}
 const labelSprite=()=>{};
 ${region('function zone(','const overlay=')}
 scene.updateMatrixWorld(true);
 return {floors,room5F,guestRoom,roomSecond5F,secondGuestRoom,roomCorridor5F,guestCorridor,outlineClearance,roomCoreApproach5F,meshSectionXZ,coreC};
`)(T,+center[1],+center[2]);

const {floors,room5F:room,guestRoom,outlineClearance}=F;
const f=floors.find(f=>f.id==='5F');
const ring=([x0,x1,z0,z1])=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const edges=ring=>ring.map((p,i)=>[p,ring[(i+1)%ring.length]]);
const bounds=o=>{const {min,max}=new T.Box3().setFromObject(o,true);return [min.x,max.x,min.z,max.z];};
const inside=([x,z],q)=>q.reduce((s,[a,b],i)=>{
 const [c,d]=q[(i+1)%q.length];return (b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a?!s:s;
},false);
const slab=f.slab.surfaces.find(s=>inside(room.route[0],s.outer));
const width=room.routeWidth/2;
const support=route=>{
 assert(route.every(p=>inside(p,slab.outer)&&!slab.holes.some(q=>inside(p,q))));
 assert(outlineClearance(route,edges(slab.outer))>width);
 for(const hole of slab.holes)assert(outlineClearance(route,edges(hole))>width);
};
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
const sceneSlabs=f.group.children.filter(o=>o.userData.surface==='slab');
const partitions=guestRoom.g.children.filter(o=>o.userData.interior==='partition');

test('5F room data is generated from the independent source and room is the approved Deluxe area range',()=>{
 assert.deepEqual(room,expected);
 assert.equal(f.y,20);
 assert(Math.abs(f.slab.netArea-8712.001702)<1e-6);
 assert.equal(guestRoom.g.parent,f.group);
 const [x0,x1,z0,z1]=room.bounds;
 assert.equal((x1-x0)*(z1-z0),room.area);
 assert(room.area>=65&&room.area<=80);
 assert.equal(partitions.length,8);
 assert.equal(guestRoom.g.children.filter(o=>['bed','bath','vanity'].includes(o.userData.interior)).length,3);
});

test('guest and bath routes are joined, continuously supported and clear of actual interior and structural meshes',()=>{
 const built=f.circulation.programApproaches.find(a=>a.zoneId==='5F-C');
 assert.deepEqual(room.route[0],built.points.at(-1));
 assert.deepEqual(room.bathRoute[0],room.route[3]);
 const footprint=[...ring(room.bounds),ring(room.bounds)[0]];
 support(footprint);
 const blockers=[...f.group.children.filter(o=>['column','coreWall','beam','landingGuard'].includes(o.userData.structure)),
   ...guestRoom.g.children.filter(o=>o.userData.interior)];
 let tested=0;
 for(const route of [room.route,room.bathRoute]){
  support(route);
  for(const obs of blockers){
   const b=bounds(obs);
   assert(!route.some(p=>inside(p,ring(b))),'route enters '+JSON.stringify(obs.userData));
   assert(outlineClearance(route,edges(ring(b)))>width,'route too close to '+JSON.stringify(obs.userData));
  }
  for(let i=1;i<route.length;i++){
   const [x,z]=route[i-1],[xx,zz]=route[i],n=Math.ceil(Math.hypot(xx-x,zz-z)/.1);
   for(let j=0;j<=n;j++) for(const [dx,dz] of [[0,0],[.6,0],[-.6,0],[0,.6],[0,-.6]]){
    ray.set(new T.Vector3(x+(xx-x)*j/n+dx,f.y+.3,z+(zz-z)*j/n+dz),down);
    assert(Math.abs(ray.intersectObjects(sceneSlabs)[0].point.y-f.y)<1e-6);tested++;
   }
  }
 }
 assert(tested>850);
});

test('bath and room openings are real wall gaps, with solid-wall controls',()=>{
 const at=(origin,direction)=>{ray.set(new T.Vector3(...origin),new T.Vector3(...direction));
  ray.far=.35;const found=ray.intersectObjects(partitions,false).length;ray.far=Infinity;return found;};
 for(const y of [20.22,21,22.15]){
  assert.equal(at([45.8,y,11.6],[1,0,0]),0);
  assert.equal(at([45.8,y,13],[1,0,0]),1);
  assert.equal(at([48,y,14.6],[0,0,1]),0);
  assert.equal(at([46.5,y,14.6],[0,0,1]),1);
 }
});

const {roomSecond5F:second,secondGuestRoom,roomCorridor5F:corridor,guestCorridor}=F;
const otherMeshes=[...secondGuestRoom.g.children,...guestCorridor.g.children].filter(o=>o.userData.interior);
const blockers=[...f.group.children.filter(o=>['column','coreWall','beam','landingGuard'].includes(o.userData.structure)),
 ...guestRoom.g.children.filter(o=>o.userData.interior),...otherMeshes];

test('two unique 5F rooms share one continuous party wall without duplicate coincident wall faces',()=>{
 assert.deepEqual(second,expectedSecond);
 assert.deepEqual(corridor,expectedCorridor);
 for(const data of [second,corridor]){
  const polygon=ring(data.bounds);support([...polygon,polygon[0]]);
 }
 for(const m of otherMeshes)for(const s of f.group.children.filter(o=>o.userData.structure)){
  const b=new T.Box3().setFromObject(m,true);
  assert(!b.intersectsBox(new T.Box3().setFromObject(s,true)),'interior overlaps structure: '+JSON.stringify(s.userData));
 }
 assert.equal(second.bounds[2],room.bounds[3]);
 assert.equal((second.bounds[1]-second.bounds[0])*(second.bounds[3]-second.bounds[2]),second.area);
 const shared=[...room.walls,...second.walls].filter(seg=>seg.every(([,z])=>z===18));
 assert.deepEqual(shared,[[[54,18],[46,18]]]);
 assert.equal(secondGuestRoom.g.parent,f.group);
 assert.equal(guestCorridor.g.parent,f.group);
});

test('connected corridor and both rooms clear actual obstruction meshes and have continuous 1.2 m slab support',()=>{
 assert.deepEqual(corridor.spine[0],room.route[2]);
 assert.deepEqual(corridor.spine[1],second.route[0]);
 assert.deepEqual(second.bathRoute[0],second.route[1]);
 let hits=0;
 for(const route of [room.route,room.bathRoute,corridor.spine,second.route,second.bathRoute]){
  support(route);
  for(const obs of blockers){
   const polygon=ring(bounds(obs));
   assert(!route.some(p=>inside(p,polygon)),JSON.stringify(obs.userData));
   assert(outlineClearance(route,edges(polygon))>width,JSON.stringify(obs.userData));
  }
  for(let i=1;i<route.length;i++){
   const [x,z]=route[i-1],[xx,zz]=route[i],n=Math.ceil(Math.hypot(xx-x,zz-z)/.10);
   for(let j=0;j<=n;j++)for(const a of [NaN,0,Math.PI/4,Math.PI/2,3*Math.PI/4,Math.PI,5*Math.PI/4,3*Math.PI/2,7*Math.PI/4]){
    ray.set(new T.Vector3(x+(xx-x)*j/n+(Number.isNaN(a)?0:width*Math.cos(a)),f.y+.4,z+(zz-z)*j/n+(Number.isNaN(a)?0:width*Math.sin(a))),down);
    assert(Math.abs(ray.intersectObjects(sceneSlabs)[0]?.point.y-f.y)<1e-6);
    hits++;
   }
  }
 }
 assert(hits>3200);
});

test('second room and bath have separate real openings and the party wall stays solid',()=>{
 const walls=blockers.filter(o=>o.userData.interior==='partition');
 const at=(origin,direction)=>{
  ray.set(new T.Vector3(...origin),new T.Vector3(...direction));
  ray.far=.4;const n=ray.intersectObjects(walls,false).length;ray.far=Infinity;return n;
 };
 for(const y of [20.22,21,22.15]){
  assert.equal(at([45.8,y,21.6],[1,0,0]),0);
  assert.equal(at([45.8,y,23],[1,0,0]),1);
  assert.equal(at([48,y,24.6],[0,0,1]),0);
  assert.equal(at([46.5,y,24.6],[0,0,1]),1);
  assert.equal(at([50,y,17.8],[0,0,1]),1);
 }
});

test('north gap of the 5F C core joins the room corridor with a 1.2 m supported external approach',()=>{
 const route=F.roomCoreApproach5F;
 assert.deepEqual(route,expectedApproach);
 assert.deepEqual(route.at(-1),corridor.spine[0]);
 assert.deepEqual(F.coreC.slice(0,2).map(({x,z})=>[x,z]),[[46,-16],[64,-16]]);
 support(route);
 for(const obs of blockers){
  const p=ring(bounds(obs));
  assert(!route.some(q=>inside(q,p)),JSON.stringify(obs.userData));
  assert(outlineClearance(route,edges(p))>width,JSON.stringify(obs.userData));
 }
 const coreWalls=f.group.children.filter(o=>o.userData.structure==='coreWall');
 for(const y of [20.22,21.2,22.15]){
  const hits=x=>{ray.set(new T.Vector3(x,y,-16.65),new T.Vector3(0,0,1));ray.far=.85;
   const n=ray.intersectObjects(coreWalls,false).length;ray.far=Infinity;return n;};
  for(const x of [54.4,55,55.6])assert.equal(hits(x),0);
  for(const x of [50,60])assert(hits(x)>0);
 }
 for(let i=1;i<route.length;i++){
  const [x,z]=route[i-1],[xx,zz]=route[i],n=Math.ceil(Math.hypot(xx-x,zz-z)/.1);
  for(let j=0;j<=n;j++)for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
   ray.set(new T.Vector3(x+(xx-x)*j/n+width*Math.cos(a),f.y+.4,z+(zz-z)*j/n+width*Math.sin(a)),down);
   assert(Math.abs(ray.intersectObjects(sceneSlabs)[0]?.point.y-f.y)<1e-6);
  }
 }
});

test('the actual legacy C volume cuts across 5F and has no door or walkable floor implied by the projection',()=>{
 const definition=script.match(/const legacyWingCBlock=box\(([^;]+)\);/)?.[1];
 assert(definition);
 const box=(w,h,d,m,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d));o.position.set(x,y,z);return o;};
 const legacy=new Function('box','red','mainMass','return box('+definition+')')(box,null,null);
 for(const y of [f.y-0.2,f.y+.22,f.y+1.2,f.y+2.15,f.top-.2]){
  const segments=F.meshSectionXZ(legacy,y), points=segments.flat();
  assert.equal(segments.length,8);
  assert.deepEqual([0,1].map(i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))]),[[10,22],[-14,20]]);
  for(const [x,z] of [...F.roomCoreApproach5F,...ring(room.bounds),...ring(second.bounds)])assert(inside([x/3,z/3],ring([10,22,-14,20])));
  ray.set(new T.Vector3(9.8,y,-1),new T.Vector3(1,0,0));
  assert(Math.abs(ray.intersectObject(legacy)[0].point.x-10)<1e-6);
 }
 // The volume's only top surface, at Y=39, is not the Y=20 plan slab.
 ray.set(new T.Vector3(16,41,3),down);
 assert.equal(ray.intersectObject(legacy)[0].point.y,39);
 assert.equal(F.meshSectionXZ(legacy,39.1).length,0);
});
