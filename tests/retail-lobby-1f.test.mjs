import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';
import {RETAIL_LOBBY as R, buildRetailLobby1F,retailRouteLength as length,retailRoutePoint as point} from '../src/retail-lobby-1f.mjs';

const m=buildRetailLobby1F(),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
function hit(x,z,y,vector,far,groups){
 ray.set(new T.Vector3(x+R.center[0],y,z+R.center[1]),vector);ray.far=far;
 return ray.intersectObjects(groups,true);
}
function physical(x,z){
 assert(hit(x,z,.05,down,.06,[m.surfaces]).some(h=>Math.abs(h.point.y)<1e-6),`no floor ${x},${z}`);
 assert(!hit(x,z,2.10,down,2.101,[m.solids,m.guards]).length,`obstacle ${x},${z}`);
}
test('path is reversible; every sampled 1.8 m stripe uses physical geometry, never inlays',()=>{
 let n=0;
 for(let i=0;i<=650;i++)for(let j=-6;j<=6;j++){
  const p=point(length*i/650,j*.15),back=point(length*(1-(650-i)/650),j*.15);
  assert(Math.hypot(p.x-back.x,p.z-back.z)<1e-6);
  physical(p.x,p.z);n++;
 }
 assert.equal(n,8463);
 for(const s of R.stops)for(let k=0;k<=4;k++)for(let i=0;i<48;i++)
  physical(s.x+Math.cos(i*Math.PI/24)*k*.225,s.z+Math.sin(i*Math.PI/24)*k*.225);
});
test('actual apron and chamber meet with no support gap along the threshold',()=>{
 for(let j=-12;j<=12;j++)for(let i=0;i<=500;i++)physical(j*.15,14.65+i*.0018);
 assert.equal(m.chamber.parent,m.arrival.parent);
 assert(!hit(3,19.1,.05,down,.06,[m.surfaces]).length,'off-deck is not supported');
 assert(!hit(0,20.7,.05,down,.06,[m.surfaces]).length,'outside closed apron');
});
test('actual open doorway and solid adjacent glazing; physical upper head',()=>{
 const inward=new T.Vector3(0,0,-1);
 for(const y of [.08,1.1,2.10,3.15]){
  for(let n=-9;n<=9;n++)assert(!hit(n*.28,16,y,inward,1.7,[m.solids]).length,'portal obstructed');
  for(const x of [-3.55,3.55])assert(hit(x,16,y,inward,1.7,[m.solids]).length,'negative flank passed through');
 }
 assert(hit(0,16,3.25,inward,1.7,[m.solids]).some(x=>x.object.name==='portal head, never infill'));
});
test('outer forecourt has guards and independent reception/lounge furniture is not traversable',()=>{
 const outward=new T.Vector3(0,0,1);
 for(let i=-13;i<=13;i++)
  assert(hit(i*.20,20.1,.75,outward,.8,[m.guards]).some(h=>h.object.name==='independent apron edge'));
 for(let i=0;i<=24;i++)for(const sign of [-1,1]){
  const vec=new T.Vector3(sign,0,0);
  assert(hit(sign*2.2,15.95+i*.18,.75,vec,1.5,[m.guards]).length);
 }
 for(const p of [[2.75,5.4],[1.97,.55],[-6.2,4.7],[-6.2,7.2],[R.reserve.x,R.reserve.z]])
  assert(hit(...p,2.1,down,2.101,[m.solids,m.guards]).length);
});
test('ground stays solid below open atrium; 2F link reservation is closed and fits a gap of retained standalone ring',()=>{
 const up=new T.Vector3(0,1,0);
 for(let i=0;i<96;i++){
  const a=i*Math.PI/48;
  const x=(R.atrium-.08)*Math.cos(a),z=(R.atrium-.08)*Math.sin(a);
  assert(hit(x,z,.05,down,.06,[m.surfaces]).length);
  assert(!hit(x,z,5.75,up,R.ceiling-5.75,[m.surfaces,m.solids,m.guards]).length);
 }
 assert.deepEqual(R.center,[-7.8,-14.181793068761735]);
 const {x,z,w,d,upperY,closed}=R.reserve;assert(closed&&upperY===6);
 for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2]){
  const r=Math.hypot(x+dx,z+dz),a=Math.abs(Math.atan2(z+dz,x+dx));
  assert(r>9.70&&r<14.85&&a<Math.PI/4-.46);
 }
 for(const [a,b] of [[[0,2.25],[8.45,2.25]],[[8.45,2.25],[8.45,0]],[[8.45,0],[10.60,0]]]){
  const [x,z]=a,[endX,endZ]=b,l=Math.hypot(endX-x,endZ-z),dx=(endX-x)/l,dz=(endZ-z)/l;
  for(let i=0;i<=120;i++)for(let j=-4;j<=4;j++)physical(x+dx*l*i/120-dz*j*.225,z+dz*l*i/120+dx*j*.225);
 }
});
test('pinned legacy exterior cannot be a shared-world ingress: production podium solid in route envelope',async()=>{
 const src=await readFile(new URL('../worker.js',import.meta.url),'utf8');
 const html=JSON.parse(src.match(/new Response\(("(?:[^"\\]|\\[\s\S])*")/)[1]);
 const [,dx,dz,cx,cz]=html.match(/DX=(-?[\d.]+),DZ=(-?[\d.]+),CX=(-?[\d.]+),CZ=(-?[\d.]+);/).map(Number);
 const [,rt,rb,h,x,y,z,n]=html.match(/cyl\(([\d.]+),([\d.]+),([\d.]+),cream,(-?[\d.]+),([\d.]+),(-?[\d.]+),podium,(\d+)\)/).map(Number);
 assert.deepEqual([dx+x,dz+z],[cx,cz]);assert.deepEqual([cx,cz],R.center);
 assert.deepEqual([rt,rb,y-h/2,y+h/2],[15.2,15.2,0,12]);
 const old=new T.Mesh(new T.CylinderGeometry(rt,rb,h,n),new T.MeshBasicMaterial({side:T.DoubleSide}));
 old.position.set(cx,y,cz);old.updateMatrixWorld(true);
 for(let j=-6;j<=6;j++)for(const y of [.12,1.52,2.10]){
  const inward=new T.Vector3(0,0,-1),res=hit(j*.15,19.1,y,inward,8,[old]);
  assert(res.length&&res[0].point.z-cz>15.14,'legacy shell remains uncut');
 }
});
