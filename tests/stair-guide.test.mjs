import * as T from 'three';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
const worker=(await import('data:text/javascript;base64,'+fs.readFileSync(new URL('../worker.js',import.meta.url)).toString('base64'))).default;
const html=await (await worker.fetch(new Request('https://preview.example/'))).text();
const scene=new T.Scene();
const fakeCtx={fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
const code=html.slice(html.indexOf('const mat='),html.indexOf('function view(p,t)'));
const guideSource=html.slice(html.indexOf('const terraceRoute4F='),html.indexOf('let basinSection'));
const {podium,stairCurve,mainMass}=new Function('T','document','scene',code+'\nreturn {podium,stairCurve,mainMass};')(T,{createElement:()=>({getContext:()=>fakeCtx})},scene);
const {terraceRoute4F,terraceRouteRadius,terraceStairGuide4F}=new Function('stairCurve',guideSource+'\nreturn {terraceRoute4F,terraceRouteRadius,terraceStairGuide4F};')(stairCurve);

const deck=podium.children.find(o=>o.geometry?.parameters?.radiusTop===15.3&&o.geometry?.parameters?.height===.08);
const steps=scene.children.filter(m=>m.geometry?.parameters?.width===3.5&&m.geometry?.parameters?.depth===.65&&m.geometry?.parameters?.height===.36);
scene.updateMatrixWorld(true);
const ray=new T.Raycaster(), origin=new T.Vector3(), down=new T.Vector3(0,-1,0);
const xz=v=>[v.x,v.z];
const points=(shift)=>terraceStairGuide4F(shift).map(([x,z])=>new T.Vector3(x,0,z));
const candidateBounds=new T.Box3(new T.Vector3(-3,14.8,-7),new T.Vector3(11,22.8,8));
const landing=scene.getObjectByName('upper stair north landing');
const supports=[deck,...steps,landing], scaled=1e-8, radius=terraceRouteRadius+.05, foot=.12, fullHeight=2.15;
const supportBoxes=supports.map(m=>new T.Box3().setFromObject(m,true));
function support(x,z){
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
function collect(){
 const obstacles=[];
 scene.traverse(m=>{
  if(!m.isMesh||supports.includes(m))return;
  const a=new T.Box3().setFromObject(m,true);
  if(!a.intersectsBox(candidateBounds))return;
  const g=m.geometry,attr=g.attributes.position,ix=g.index,tri=[];
  const at=i=>new T.Vector3().fromBufferAttribute(attr,ix?ix.getX(i):i).applyMatrix4(m.matrixWorld);
  for(let i=0;i<(ix?.count??attr.count);i+=3){
   const pts=[at(i),at(i+1),at(i+2)],b=new T.Box3().setFromPoints(pts);if(b.intersectsBox(candidateBounds))tri.push([b,pts]);
  }
  obstacles.push({a,tri,mid:a.getCenter(new T.Vector3()).toArray().map(x=>+x.toFixed(3))});
 });
 return obstacles;
}
const obs=collect();
function sweptSections(pp){
 const segments=[];let maxSeg=0,maxRise=0;
 for(let i=0;i<pp.length-1;i++){
  const a=pp[i],b=pp[i+1],mid=a.clone().lerp(b,.5),n=Math.hypot(b.x-a.x,b.z-a.z);
  maxSeg=Math.max(maxSeg,n);
  const h=[support(a.x,a.z),support(mid.x,mid.z),support(b.x,b.z)];
  assert(h.every(Number.isFinite),'centerline support discontinuity');
  const lo=Math.min(...h)+foot,hi=Math.max(...h)+fullHeight;
  maxRise=Math.max(maxRise,Math.max(...h)-Math.min(...h));
  const box=new T.Box3(new T.Vector3(Math.min(a.x,b.x)-radius,lo,Math.min(a.z,b.z)-radius),new T.Vector3(Math.max(a.x,b.x)+radius,hi,Math.max(a.z,b.z)+radius));
  assert(candidateBounds.containsBox(box),'diagnostic bounds exclude part of route');
  segments.push({a,b,lo,hi,box});
 }
 return {segments,maxSeg,maxRise};
}
function audit(segments){
 const found=[];
 for(const ob of obs){
  const hits=[];
  for(let i=0;i<segments.length;i++){
   const {a,b,lo,hi,box}=segments[i];if(!ob.a.intersectsBox(box))continue;
   let min=Infinity;
   for(const [t,p] of ob.tri){
    if(!t.intersectsBox(box))continue;
    const clip=cut(cut(p,lo,true),hi,false), d=distance(a,b,clip);
    if(d<min)min=d;
   }
   if(min<=radius+scaled)hits.push({i,min});
  }
  if(hits.length)found.push({mid:ob.mid,segments:hits.length,first:hits[0].i,gap:Math.min(...hits.map(x=>x.min))});
 }
 return found;
}

test('The 4F stair guide joins the existing green route to the supported north platform without moving trim',()=>{
 const pp=points();
 assert.equal(terraceRouteRadius,.60);
 assert.deepEqual([pp[0].x,pp[0].z],terraceRoute4F.at(-1));
 assert(Math.abs(pp.at(-1).x-8.65)<1e-9&&Math.abs(pp.at(-1).z+3)<1e-9);
 const {segments,maxSeg,maxRise}=sweptSections(pp);
 assert.equal(segments.length,690);
 assert(maxSeg<.041&&maxRise<.141);
 assert.deepEqual(audit(segments),[]);
 const old=points(0),hits=audit(sweptSections(old).segments);
 assert(hits.some(h=>h.mid[0]===9.7&&h.mid[1]===21.871&&h.gap<.501),JSON.stringify(hits));
 // Section width, not continuous gait: test each displayed segment end and midpoint.
 let samples=0,smax=0;
 for(let i=0;i<segments.length;i++){
  const {a,b}=segments[i],l=Math.hypot(b.x-a.x,b.z-a.z),nx=-(b.z-a.z)/l,nz=(b.x-a.x)/l;
  for(const s of [0,.5,1]){
   const x=a.x+(b.x-a.x)*s,z=a.z+(b.z-a.z)*s,y=support(x,z);
   for(let j=-6;j<=6;j++){
    const h=support(x+j*.1*nx,z+j*.1*nz);samples++;
    assert(Number.isFinite(h),JSON.stringify({i,s,j,x,z}));
    smax=Math.max(smax,Math.abs(h-y));
   }
  }
 }
 assert.equal(samples,26910);
 assert(smax<.281);
 console.log('4F stair guide',{samples,smax,maxSeg,maxRise,bodyRadius:radius,uncorrectedHits:hits});
});

test('north landing is at 5F datum and remains blocked to the east by the legacy wall',()=>{
 const b=new T.Box3().setFromObject(landing,true);
 const mass=mainMass.children.find(o=>o.geometry?.parameters?.width===12 && o.geometry?.parameters?.depth===34);
 assert(mass);
 assert(Math.abs(b.max.y-20.01011236)<1e-6);
 for(const z of [-2,-3,-4,-5,-6,-7,-8,-9,-10,-11,-12]){
  for(const y of [.3,1,1.8]){
   ray.set(origin.set(8.65,b.max.y+y,z),new T.Vector3(1,0,0));
   const hit=ray.intersectObject(mass,false)[0];
   assert(Math.abs(hit.point.x-10)<1e-6);
  }
 }
});
