import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';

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
 return {floors,bPoly,coreA,coreB,coreC,liftLink,lobbyVoid,atrium,cutUnion,polygonParts,rect};
`)(T,+center[1],+center[2]);

const close=(a,b,t=.02)=>assert(Math.abs(a-b)<t,`${a} != ${b}`);
const inside=([x,z],q)=>q.reduce((s,[a,b],i)=>{
 const [c,d]=q[(i+1)%q.length];return (b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a?!s:s;
},false);
const contents=(f,kind)=>f.group.children.filter(o=>o.userData.surface===kind);
const points=p=>p.map(q=>[q.x,q.z]);
const ray=new T.Raycaster();
function hit(objects,p,y){
 ray.set(new T.Vector3(p[0],y+.2,p[1]),new T.Vector3(0,-1,0));ray.far=.32;
 return ray.intersectObjects(objects,false).length>0;
}
function topArea(meshes,y){
 let n=0;
 for(const m of meshes){const p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i+=3){
   const a=i,b=i+1,c=i+2;
   if([a,b,c].every(j=>Math.abs(p.getY(j)+m.position.y-y)<1e-5))
    n+=Math.abs((p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-(p.getX(c)-p.getX(a))*(p.getZ(b)-p.getZ(a)))/2;
  }
 }
 return n;
}
const shaftPolys=[F.coreA,F.coreB,F.coreC,F.liftLink];
test('every actual slab meshes to measured area; 5–7F subtract edge notch and 8–11F stay unchanged',()=>{
 const areas={'5F':8712,'6F':9552,'7F':8859,'8F':9552.0017,'9F':9997.8384,'10F':9997.8384,'11F':9997.8384};
 for(const f of F.floors){
  const slabs=contents(f,'slab');assert(slabs.length);
  const actual=topArea(slabs,f.y);close(actual,f.slab.netArea,.06);
  if(areas[f.id])close(actual,areas[f.id],.06);
  if(f.id.startsWith('B'))close(actual,240*230-954);
  console.log(f.id,f.slab.netArea.toFixed(4),f.slab.surfaces.length);
 }
});
test('raycast cannot select slab or colored surface inside any of the underground shafts',()=>{
 for(const f of F.floors.slice(0,4)){
  const slab=contents(f,'slab'),zones=contents(f,'zone');
  assert.equal(slab.length,1);assert.equal(zones.length,3);
  // Fully covered by the first two colored stripes except for known gaps at -66..-62 and 12..16.
  // Compare exact strip-minus-shaft area against a known independent clipping calculation.
  close(topArea(zones,f.y+.085),3*74*210-948.866979,.06);
  for(const q of shaftPolys){
   const w=points(q);
   for(const u of [.15,.4,.6,.85])for(const v of [.15,.4,.6,.85]){
    const p=w[0].map((a,i)=>a+u*(w[1][i]-a)+v*(w[3][i]-a));
    assert(!hit(slab,p,f.y),`${f.id} slab fills shaft at ${p}`);
    assert(!hit(zones,p,f.y),`${f.id} zone fills shaft at ${p}`);
   }
  }
  for(const p of [[-110,-100],[-20,-100],[35,-100]]){
   assert(hit(slab,p,f.y));assert(hit(zones,p,f.y));
  }
  for(const zone of f.zones){
   assert(shaftPolys.every(q=>!inside(zone.label,points(q))));
   assert(hit(zones,zone.label,f.y));
  }
 }
});
test('5–7F notch opens through the slab edge; 2/3F preserve both separate voids',()=>{
 const centroid=q=>points(q).reduce((a,p)=>a.map((m,i)=>m+p[i]/q.length),[0,0]);
 for(const f of F.floors.filter(f=>['5F','6F','7F'].includes(f.id))){
  const p=centroid(F.coreB);
  assert(!hit(contents(f,'slab'),p,f.y));
  assert(!f.slab.surfaces.some(s=>s.holes.some(q=>inside(p,q))),'edge notch is not an enclosed hole');
 }
 for(const f of F.floors.filter(f=>['2F','3F'].includes(f.id))){
  for(const q of [F.lobbyVoid,F.atrium]){
   assert(!hit(contents(f,'slab'),centroid(q),f.y));
   assert.equal(f.slab.surfaces.flatMap(p=>p.holes).filter(p=>inside(centroid(q),p)).length,1);
  }
 }
 const f=F.floors.find(f=>f.id==='4F');
 assert(hit(contents(f,'slab'),centroid(F.bPoly),f.y),'4F garden retains solid floor');
});
test('boolean difference unions overlapping cuts and keeps disconnected pieces',()=>{
 const {rect,cutUnion,polygonParts}=F;
 const w=polygonParts(cutUnion([rect(0,20,0,12),rect(25,30,0,10)],[rect(4,10,3,8),rect(7,13,4,9),rect(15,21,0,10)]));
 assert.equal(w.length,2);assert.equal(w.flatMap(p=>p.holes).length,1);
 const area=q=>q.reduce((s,p,i)=>s+p.x*q[(i+1)%q.length].z-p.z*q[(i+1)%q.length].x,0)/2;
 close(w.reduce((s,p)=>s+area(p.outer)+p.holes.reduce((a,h)=>a+area(h),0),0),192);
});
