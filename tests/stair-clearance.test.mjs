import * as T from 'three';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
const worker=(await import('data:text/javascript;base64,'+fs.readFileSync(new URL('../worker.js',import.meta.url)).toString('base64'))).default;
const html=await (await worker.fetch(new Request('https://preview.example/'))).text();
const scene=new T.Scene();
const fakeCtx={fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
const code=html.slice(html.indexOf('const mat='),html.indexOf('function view(p,t)'))
.replace('let a=.2+i*.33,x=12*Math.cos(a),z=2+12*Math.sin(a);','const prev=new Set(scene.children);let a=.2+i*.33,x=12*Math.cos(a),z=2+12*Math.sin(a);')
.replace('s*.25,.23,t*.25,g)}}','s*.25,.23,t*.25,g)} for(const m of scene.children)if(!prev.has(m))m.traverse(n=>n.userData.cafe=i);}')
.replace('let a=i*.22,x=14.7*Math.cos(a),z=2+14.7*Math.sin(a);','const prev=new Set(scene.children);let a=i*.22,x=14.7*Math.cos(a),z=2+14.7*Math.sin(a);')
.replace('flowers(x,Y+.7,z)}','flowers(x,Y+.7,z);for(const m of scene.children)if(!prev.has(m))m.traverse(n=>n.userData.planter=i); }');
const fixture=(target,source)=>new Function('T','document','scene',source+'\nreturn {podium,podiumDetail,gardenBasin,stairCurve,CX,CZ,portal,L,gallery,mainMass,trim,pts,left,right,throat,DX,DZ,remapY};')(T,{createElement:()=>({getContext:()=>fakeCtx})},target);
const data=fixture(scene,code);
const {podium,podiumDetail,gardenBasin,stairCurve,CX,CZ,portal,L,gallery,mainMass,trim}=data;
const baselineScene=new T.Scene();
const original=code.replace('rail(pts.slice(0,throat.eastRim+1),podiumDetail);rail(pts.slice(throat.westRim),podiumDetail);','rail(pts,podiumDetail);')
.replace(/^railCap\((?:right|left)\[throat\.stairRailIndex\].*guard return';$/gm,'');
assert(!original.includes("guard return'"));
const baseline=fixture(baselineScene,original);
baselineScene.updateMatrixWorld(true);
const deck=podium.children.find(o=>o.geometry?.parameters?.radiusTop===15.3&&o.geometry?.parameters?.height===.08);
const steps=scene.children.filter(m=>m.geometry?.parameters?.width===3.5&&m.geometry?.parameters?.depth===.65&&m.geometry?.parameters?.height===.36);
scene.updateMatrixWorld(true);
const ray=new T.Raycaster(), origin=new T.Vector3(), down=new T.Vector3(0,-1,0);
const xz=v=>[v.x,v.z];
const pp=stairCurve.getPoints(600);
const groups={};
const candidateBounds=new T.Box3().setFromPoints(pp);
candidateBounds.expandByVector(new T.Vector3(1,9,1));candidateBounds.min.y=14.8;candidateBounds.max.y=22.45;
const supports=[deck,...steps], scaled=1e-8, radius=.60, foot=.12, fullHeight=2.15;
const supportBoxes=supports.map(m=>new T.Box3().setFromObject(m,true));
function support(x,z,balcony=false){
 ray.set(origin.set(x,55,z),down);
 return Math.max(...supports.map((m,i)=>{const b=supportBoxes[i];return b.min.x>x||b.max.x<x||b.min.z>z||b.max.z<z?-Infinity:ray.intersectObject(m,false)[0]?.point.y??-Infinity;}));
}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const between=(a,b,c)=>Math.min(a[0],b[0])-scaled<=c[0]&&c[0]<=Math.max(a[0],b[0])+scaled&&Math.min(a[1],b[1])-scaled<=c[1]&&c[1]<=Math.max(a[1],b[1])+scaled;
const ptseg=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],d=dx*dx+dz*dz,t=d?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/d)):0;return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t);};
function segseg(a,b,c,d){
 const s=cross(a,b,c),t=cross(a,b,d),u=cross(c,d,a),v=cross(c,d,b);
 if((s*t<0&&u*v<0)||(Math.abs(s)<scaled&&between(a,b,c))||(Math.abs(t)<scaled&&between(a,b,d))||(Math.abs(u)<scaled&&between(c,d,a))||(Math.abs(v)<scaled&&between(c,d,b)))return 0;
 return Math.min(ptseg(a,c,d),ptseg(b,c,d),ptseg(c,a,b),ptseg(d,a,b));
}
const cut=(poly,y,above)=>{
 const dst=[];
 for(let k=0;k<poly.length;k++){
  const p=poly[k],q=poly[(k+1)%poly.length],pi=above?p.y>=y:p.y<=y,qi=above?q.y>=y:q.y<=y;
  if(pi)dst.push(p);
  if(pi!==qi)dst.push(p.clone().lerp(q,(y-p.y)/(q.y-p.y)));
 }
 return dst;
};
function distance(a,b,v){
 if(!v.length)return Infinity;
 const pa=xz(a),pb=xz(b),p=v.map(xz);
 const twice=p.reduce((s,q,i)=>s+q[0]*p[(i+1)%p.length][1]-q[1]*p[(i+1)%p.length][0],0);
 if(Math.abs(twice)>scaled&&(p.every((q,i)=>Math.sign(twice)*cross(q,p[(i+1)%p.length],pa)>=-scaled)||p.every((q,i)=>Math.sign(twice)*cross(q,p[(i+1)%p.length],pb)>=-scaled)))return 0;
 return Math.min(...p.map((q,i)=>segseg(pa,pb,q,p[(i+1)%p.length])));
}
function collect(move={},world=scene,pdf=data){
 const obstacles=[];
 world.traverse(m=>{
  if(!m.isMesh)return;
  const params=m.geometry.parameters;
  if((m.parent===pdf.podium&&params?.radiusTop===15.3&&params?.height===.08)||
     (m.parent===world&&params?.width===3.5&&params?.depth===.65&&params?.height===.36))return;
  const a=new T.Box3().setFromObject(m,true),c=m.userData.cafe,j=m.userData.planter, delta=move[c]??[0,0];
  const d=new T.Vector3(delta[0],0,delta[1]);a.translate(d);
  if(!a.intersectsBox(candidateBounds))return;
  const g=m.geometry,attr=g.attributes.position,ix=g.index,tri=[];
  const at=i=>new T.Vector3().fromBufferAttribute(attr,ix?ix.getX(i):i).applyMatrix4(m.matrixWorld).add(d);
  for(let i=0;i<(ix?.count??attr.count);i+=3){
   const pts=[at(i),at(i+1),at(i+2)],b=new T.Box3().setFromPoints(pts);if(b.intersectsBox(candidateBounds))tri.push([b,pts]);
  }
  const ps=g.parameters,lab=c!==undefined?'café '+c:j!==undefined?'planter '+j:m.parent===pdf.gallery?'gallery':m.parent===pdf.podiumDetail?'podiumDetail':m.parent===world?'detached':m.parent===pdf.portal?'portal':'other';
  obstacles.push({a,tri,lab,p:(ps.width??ps.radiusTop??''),type:g.type,mid:a.getCenter(new T.Vector3()).toArray().map(x=>+x.toFixed(3))});
 });
 return obstacles;
}
const bb=new T.Box3(), rec=new Map(), segments=[];
let maxSeg=0,maxRise=0;
for(let i=0;i<pp.length-1;i++){
 const a=pp[i],b=pp[i+1],mid=a.clone().lerp(b,.5),n=Math.hypot(b.x-a.x,b.z-a.z);
 maxSeg=Math.max(maxSeg,n);
 const h=[support(a.x,a.z),support(mid.x,mid.z),support(b.x,b.z)];
 if(h.some(y=>!Number.isFinite(y)))throw Error('support discontinuity');
 const lo=Math.min(...h)+foot,hi=Math.max(...h)+fullHeight;
 maxRise=Math.max(maxRise,Math.max(...h)-Math.min(...h));
 const box=new T.Box3(new T.Vector3(Math.min(a.x,b.x)-radius,lo,Math.min(a.z,b.z)-radius),new T.Vector3(Math.max(a.x,b.x)+radius,hi,Math.max(a.z,b.z)+radius));
 segments.push({a,b,lo,hi,box});
}
function audit(move={},world=scene,pdf=data){
 const obs=collect(move,world,pdf),found=[];
 for(const ob of obs){
  const hits=[];
  for(let i=0;i<segments.length;i++){
   const {a,b,lo,hi,box}=segments[i];if(!ob.a.intersectsBox(box))continue;
   let min=Infinity, floor=Infinity, ceiling=-Infinity;
   for(const [t,p] of ob.tri){
    if(!t.intersectsBox(box))continue;
    const clip=cut(cut(p,lo,true),hi,false), d=distance(a,b,clip);
    if(d<min)min=d;
    if(d<=radius+scaled){floor=Math.min(floor,...clip.map(p=>p.y));ceiling=Math.max(ceiling,...clip.map(p=>p.y));}
   }
   if(min<=radius+scaled)hits.push({i,min,floor,ceiling});
  }
  if(hits.length)found.push({lab:ob.lab,type:ob.type,p:ob.p,mid:ob.mid,segments:hits.length,u:[hits[0].i,hits.at(-1).i+1].map(x=>+(x/600).toFixed(4)),gap:+Math.min(...hits.map(x=>x.min)).toFixed(4),topY:+Math.max(...hits.map(x=>x.ceiling)).toFixed(3),baseY:+Math.min(...hits.map(x=>x.floor)).toFixed(3)});
 }
 return found;
}

// The test intentionally expects residual intersections, not a completed walk mode.
test('4F furniture stays clear and replacing the crossing guard leaves the upper failure controls',()=>{
 assert.equal(steps.length,49);
 assert(maxSeg<.04);assert(maxRise<.141);
 const before=audit({3:[-4.25,10]}),after=audit();
 const cafe=r=>r.filter(x=>x.lab==='café 3'),rest=r=>r.filter(x=>x.lab!=='café 3');
 assert.equal(cafe(before).length,10);
 assert(cafe(before).some(x=>x.type==='CylinderGeometry'&&x.p===.68&&x.gap===0));
 assert.deepEqual(cafe(after),[]);
 assert.deepEqual(rest(after),rest(before));
 const oldGuard=audit({},baselineScene,baseline), low=x=>x.lab==='podiumDetail'&&x.u[1]<.13;
 assert.equal(oldGuard.filter(low).length,6);
 assert(oldGuard.filter(low).some(x=>x.type==='LatheGeometry'&&x.gap===0));
 assert.deepEqual(after,oldGuard.filter(x=>!low(x)));
 assert.equal(rest(after).length,13);
 assert(rest(after).some(x=>x.p===2.3&&x.type==='BoxGeometry'&&x.gap===0&&x.u[0]>.60&&x.u[1]>.89));
 assert(rest(after).some(x=>x.p===.7&&x.u[0]>=.96));
});

test('4F moved café assembly stays supported, clear of fixtures and green terrace path',()=>{
 const furniture=[], all=[];
 scene.traverse(m=>{
  if(!m.isMesh||m===deck)return;
  const b=new T.Box3().setFromObject(m,true);
  if(m.userData.cafe===3)furniture.push(b);
  else if(b.max.y>=15.10&&b.min.y<=16.30&&b.max.x>=3&&b.min.x<=7&&b.max.z>=-14&&b.min.z<=-8)all.push([m,b]);
 });
 assert.equal(furniture.length,21);
 const route=[[-9.75,-27],[3.5,-8.75],[3.5,-7],[2.25,-6.5],[-3.75,-5],[-7.8,-4.5151264],[-1.05,-4.2]];
 let clearance=Infinity,rim=Infinity;
 for(const b of furniture){
  const corners=[[b.min.x,b.min.z],[b.min.x,b.max.z],[b.max.x,b.max.z],[b.max.x,b.min.z]];
  for(const p of corners){
   rim=Math.min(rim,15.3*Math.cos(Math.PI/112)-Math.hypot(p[0]-CX,p[1]-CZ));
   ray.set(origin.set(p[0],22,p[1]),down);
   assert(Math.abs(ray.intersectObject(deck,false)[0]?.point.y-15.0674157)<1e-6);
  }
  for(let k=0;k<corners.length;k++)for(let j=1;j<route.length;j++)clearance=Math.min(clearance,segseg(corners[k],corners[(k+1)%corners.length],route[j-1],route[j]));
  const envelope=b.clone();envelope.min.y=Math.max(15.10,envelope.min.y);envelope.expandByVector(new T.Vector3(.10,0,.10));
  for(const [m,bb] of all){
   if(!bb.intersectsBox(envelope))continue;
   const g=m.geometry,a=g.attributes.position,ix=g.index;
   const at=i=>new T.Vector3().fromBufferAttribute(a,ix?ix.getX(i):i).applyMatrix4(m.matrixWorld);
   for(let i=0;i<(ix?.count??a.count);i+=3)assert(!envelope.intersectsTriangle(new T.Triangle(at(i),at(i+1),at(i+2))), 'placed furniture intersects another fixture');
  }
 }
 assert(rim>.72);
 assert(clearance>.865);
});

test('4F two short guard returns meet original rim and stair posts and preserve the rest of the circular guard',()=>{
 const {pts,left,right,DX,DZ,throat,remapY}=data;
 const findCaps=group=>group.children.filter(m=>m.geometry?.parameters?.width===.22&&m.geometry?.parameters?.height===.15);
 const worldXz=m=>{const v=m.getWorldPosition(new T.Vector3());return xz(v);};
 const caps=findCaps(podiumDetail), oldCaps=findCaps(baseline.podiumDetail);
 const removed=new Set(Array.from({length:6},(_,i)=>i+throat.eastRim));
 assert.equal(oldCaps.length,110);
 assert.deepEqual(caps.map(worldXz),oldCaps.filter((_,i)=>!removed.has(i)).map(worldXz));
 const sides=[['east',throat.eastRim,right],['west',throat.westRim,left]];
 for(const [name,j,side] of sides){
  const A=pts[j].map((v,k)=>v+[DX,0,DZ][k]), B=side[throat.stairRailIndex];
  const cap=scene.getObjectByName('4F '+name+' stair guard return');assert(cap);
  const distance3=Math.hypot(...A.map((v,k)=>v-B[k]));
  assert(distance3>.46&&distance3<.58);assert.equal(cap.geometry.parameters.depth,distance3+.05);
  assert(Math.abs(cap.position.x-(A[0]+B[0])/2)<1e-8&&Math.abs(cap.position.z-(A[2]+B[2])/2)<1e-8);
  // Positive controls: both end posts remain real shapes, not just guide markers.
  const post=(list,[x,,z])=>list.find(m=>m.geometry?.type==='LatheGeometry'&&Math.hypot(worldXz(m)[0]-x,worldXz(m)[1]-z)<1e-8);
  assert(post(podiumDetail.children,A));assert(post(scene.children,B));
  assert(Number.isFinite(support(A[0],A[2]))&&Math.abs(support(B[0],B[2])-remapY(B[1]))<.141);
  const halfFoot=.60;
  const chord=pp.slice(0,90).map(xz);
  assert(Math.min(...chord.slice(1).map((v,k)=>segseg(chord[k],v,[A[0],A[2]],[B[0],B[2]])))>halfFoot+.11);
 }
 for(let i=0;i<90;i++){
  const P=pp[i],Q=pp[i+1],d=Math.hypot(P.x-Q.x,P.z-Q.z);
  for(const side of [-.6,0,.6]){
   const x=P.x+side*(P.z-Q.z)/d,z=P.z+side*(Q.x-P.x)/d;
   const y=support(x,z);
   assert(Number.isFinite(y)&&Math.abs(y-support(P.x,P.z))<.45,'lower throat samples remain supported');
  }
 }
});
