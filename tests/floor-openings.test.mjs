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

// Independently intersect world-space Three.js rectangles with convex polygons.
// The tolerance accommodates BoxGeometry float coordinates, not a gap in the model.
function worldBox(mesh){
 mesh.geometry.computeBoundingBox();
 const {min,max}=mesh.geometry.boundingBox;
 const p=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(mesh.matrixWorld);
 return {
  poly:[[min.x,min.z],[max.x,min.z],[max.x,max.z],[min.x,max.z]].map(([x,z])=>p(x,min.y,z)),
  bottom:p(min.x,min.y,min.z).y,
  top:p(max.x,max.y,max.z).y
 };
}
const cross2=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
function convexOverlap(a,b){
 let p=a;const sign=Math.sign(cross2(b[0],b[1],b[2]));
 for(let i=0;i<b.length;i++){
  const c=b[i],d=b[(i+1)%b.length];
  p=p.flatMap((v,j)=>{
   const w=p[(j+1)%p.length],s=sign*cross2(c,d,v),t=sign*cross2(c,d,w);
   return [...(s>=0?[v]:[]),...((s>=0)!==(t>=0)?[v.clone().lerp(w,s/(s-t))]:[])];
  });
 }
 return Math.abs(p.reduce((s,v,i)=>{const w=p[(i+1)%p.length];return s+v.x*w.z-v.z*w.x;},0))/2;
}
const members=(f,role)=>f.group.children.filter(o=>o.userData.structure===role).map(o=>({...worldBox(o),row:o.userData.row}));
const areaTolerance=.0001;
test('B4–11F structural meshes clear each opening with full XZ footprints and Y overlap',()=>{
 for(const [i,f] of F.floors.entries()){
  const columns=members(f,'column'),beams=members(f,'beam');
  assert.equal(columns.length,i<4?497:i<=6?67:48,f.id);
  assert.equal(beams.length,i<4?0:6,f.id);
  assert.equal(columns.length,f.columns.length);
  for(const o of [...columns,...beams]){
   assert(Math.min(o.top,f.top)-Math.max(o.bottom,f.y)>.6);
   for(const opening of f.openings)assert(convexOverlap(o.poly,opening)<areaTolerance,`${f.id} member overlaps opening`);
   if(o.row&&F.floors[i+1]){
    for(const opening of F.floors[i+1].openings)assert(convexOverlap(o.poly,opening)<areaTolerance,`${f.id} header enters upper opening`);
   }
  }
  for(const c of columns){
   const center=c.poly.reduce((p,q)=>p.add(q),new T.Vector3()).multiplyScalar(.25);
   for(const p of c.poly.map(v=>v.clone().lerp(center,.002))){
    assert(hit(contents(f,'slab'),[p.x,p.z],f.y),`${f.id} column lacks slab support at ${p.x},${p.z}`);
   }
  }
 }
});
test('split beam ends meet shaft walls without crossing doors; every segment retains column bearing',()=>{
 for(const f of F.floors.slice(4)){
  const beams=members(f,'beam'),walls=members(f,'coreWall'),columns=members(f,'column');
  const groups=Object.groupBy(beams,b=>b.row);
  for(const [row,segments] of Object.entries(groups)){
   assert.equal(segments.length,row==='C34'||row==='A-5'?1:2);
   for(const b of segments){
    assert(columns.some(c=>convexOverlap(b.poly,c.poly)>.2),`${f.id} ${row} floating beam`);
    const supports=walls.filter(w=>convexOverlap(b.poly,w.poly)>.15);
    if(row!=='C34')assert.equal(supports.length,1,`${f.id} ${row} lacks shaft wall bearing`);
    else {close(b.poly[0].distanceTo(b.poly[1]),94,.0001);assert.equal(supports.length,0);}
   }
  }
  for(const opening of shaftPolys){
   const [a,b]=opening;
   const u=b.clone().sub(a).normalize(),n=new T.Vector3(-u.z,0,u.x);
   const p=a.clone().lerp(b,.36),q=a.clone().lerp(b,.64);
   const door=[p.clone().addScaledVector(n,-.25),q.clone().addScaledVector(n,-.25),q.clone().addScaledVector(n,.25),p.clone().addScaledVector(n,.25)];
   for(const o of [...beams,...columns,...walls])assert(convexOverlap(o.poly,door)<areaTolerance,`${f.id} blocked doorway`);
  }
 }
});
test('adjusted columns align through levels and cantilever ribs retain original bearing',()=>{
 const match=(f,x,z)=>f.columns.some(p=>Math.hypot(p[0]-x,p[1]-z)<1e-6);
 for(const f of F.floors.slice(0,4))assert(match(f,-35,-85.25));
 const transform=(x,z)=>[30+Math.cos(Math.PI/6)*x-.5*z,-42+.5*x+Math.cos(Math.PI/6)*z];
 for(const f of F.floors.slice(4)){
  for(const [x,z] of [[-88,-5.5],[-78,-5.5],[-18.5,-5]])assert(match(f,...transform(x,z)),f.id);
  assert(!match(f,62,-7));
 }
 for(const [i,f] of F.floors.entries())if(i>=12){
  const ribs=members(f,'transfer');
  assert.equal(ribs.length,7);
  for(const r of ribs){
   assert(shaftPolys.every(q=>convexOverlap(r.poly,q)<areaTolerance));
   const below=F.floors[i-1],contacts=o=>Math.min(o.top,r.top)>Math.max(o.bottom,r.bottom)+.1;
   const column=members(below,'column').some(c=>contacts(c)&&convexOverlap(c.poly,r.poly)>.2);
   const header=members(below,'beam').some(c=>c.row==='A-5'&&contacts(c)&&convexOverlap(c.poly,r.poly)>.2);
   const wall=members(below,'coreWall').some(c=>contacts(c)&&convexOverlap(c.poly,r.poly)>.15);
   assert(column||header&&wall,`${f.id} transfer rib has no verified bearing`);
  }
 }
});

// A neutral schematic visitor footprint of radius 0.60 m, not a regulatory
// requirement or a walk-mode implementation. The ground is the real slab.
const toWorld=(x,z)=>new T.Vector3(30+x*Math.cos(Math.PI/6)-z*.5,0,-42+x*.5+z*Math.cos(Math.PI/6));
const edges=q=>q.map((p,i)=>[p,q[(i+1)%q.length]]);
function pointSegmentDistance(p,a,b){
 const d=b.clone().sub(a), t=T.MathUtils.clamp(p.clone().sub(a).dot(d)/d.lengthSq(),0,1);
 return p.distanceTo(a.clone().addScaledVector(d,t));
}
function segmentDistance(a,b,c,d){
 const sign=(x,y)=>x*y<0;
 if(sign(cross2(a,b,c),cross2(a,b,d))&&sign(cross2(c,d,a),cross2(c,d,b)))return 0;
 return Math.min(pointSegmentDistance(a,c,d),pointSegmentDistance(b,c,d),pointSegmentDistance(c,a,b),pointSegmentDistance(d,a,b));
}
const pXZ=v=>new T.Vector3(v.x,0,v.z);
const sweepDistance=(lines,polygons)=>Math.min(Infinity,...lines.flatMap(([a,b])=>polygons.flatMap(q=>edges(q).map(([c,d])=>segmentDistance(a,b,c,d)))));
test('all 11 link-to-lodging routes cross the real joint on solid slab; four turn before voids',()=>{
 for(const f of F.floors.slice(4)){
  const floor=f.id,turnEnd=({'2F':-53,'3F':-53,'5F':-63,'7F':-70})[floor]??-73;
  const i=F.floors.indexOf(f),radius=.60;
  const route=f.circulation.linkToWingC.map(([x,z])=>new T.Vector3(x,0,z));
  assert(route[2].distanceTo(toWorld(turnEnd,turnEnd===-73?-8:-7))<1e-6);
  const spans=route.slice(1).map((p,j)=>[route[j],p]);
  const slabs=contents(f,'slab');
  const supportEdges=f.slab.surfaces.flatMap(s=>[s.outer,...s.holes]).map(q=>q.map(([x,z])=>new T.Vector3(x,0,z)));
  // Continuous lower bound from each route segment to every edge of the
  // independently area-checked mesh contour, plus direct rays into the mesh.
  const floorClear=sweepDistance(spans,supportEdges);
  assert(floorClear>=radius,`${floor}: floor boundary ${floorClear}`);
  const active=[...f.group.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry').map(worldBox),...(F.floors[i+1]?members(F.floors[i+1],'transfer'):[])].filter(o=>o.top>f.y+.05&&o.bottom<f.y+2.30);
  for(const origin of route){
   assert(!active.some(o=>inside([origin.x,origin.z],points(o.poly))),`${floor}: route inside obstruction`);
  }
  const bodyClear=sweepDistance(spans,active.map(o=>o.poly.map(pXZ)));
  assert(bodyClear>=radius,`${floor}: obstacle edge ${bodyClear}`);
  for(const [a,b] of spans){
   const n=Math.ceil(a.distanceTo(b)/.10);
   for(let i=0;i<=n;i++){
    const v=a.clone().lerp(b,i/n);
    assert(hit(slabs,[v.x,v.z],f.y));
    for(let j=0;j<12;j++){
     const phi=j*Math.PI/6;
     assert(hit(slabs,[v.x+radius*Math.cos(phi),v.z+radius*Math.sin(phi)],f.y));
    }
   }
  }
  if(turnEnd!==-73)for(const [z,expected] of [[-8.99,true],[-9.01,false]]){
   const v=toWorld(-82.25,z);
   assert.equal(hit(slabs,[v.x,v.z],f.y),expected,`${floor}: straight control at z=${z}`);
  }
  close(f.circulation.length,spans.reduce((s,[a,b])=>s+a.distanceTo(b),0),1e-6);
  assert.equal(f.circulation.checkedWidth,1.2);
  assert.equal(f.routeGuide.visible,false);
  console.log(floor,'route length',f.circulation.length.toFixed(2),'slab-edge/obstacle min',floorClear.toFixed(3),bodyClear.toFixed(3));
 }
});

test('plan extents agree with real slabs and landing guards are supported and scoped',()=>{
 for(const [i,f] of F.floors.entries()){
  const bounds=new T.Box3();for(const m of contents(f,'slab'))bounds.expandByObject(m,true);
  close(f.dimensions.xSpan,bounds.max.x-bounds.min.x,.0001);
  close(f.dimensions.zSpan,bounds.max.z-bounds.min.z,.0001);
  close(f.dimensions.storeyHeight,f.top-f.y,.0001);
  if(i<4){assert.equal(f.circulation,undefined);assert(f.routeGuide&&!f.routeGuide.visible);}
  const guards=members(f,'landingGuard');
  const expected={'2F':28,'3F':28,'5F':23,'7F':20}[f.id]??0;
  assert.equal(guards.length,expected);
  if(i>=4){
   // Use the doorway wall's outer face, not a ray projected into the shaft.
   for(const dx of [-.60,0,.60]){
    const l=toWorld(-82.25+dx,-4.31),m=toWorld(-82.25+dx,-4.65);
    const sx=contents(f,'slab');
    assert(hit(sx,[l.x,l.z],f.y)&&hit(sx,[m.x,m.z],f.y),f.id+' doorway approach');
    for(const o of members(f,'coreWall'))assert(sweepDistance([[l,m]],[o.poly.map(pXZ)])>.01);
   }
  }
  for(const o of guards){
   for(const p of o.poly)assert(hit(contents(f,'slab'),[p.x,p.z],f.y),f.id+' unsupported guard');
  }
 }
});

test('remaining three passenger cores connect to the existing spine on all 11 upper floors',()=>{
 const radius=.60;
 const shaftByName={A:F.coreA,B:F.coreB,C:F.coreC};
 for(const [i,f] of F.floors.entries()){
  if(i<4)continue;
  const all=f.circulation.coreBranches;
  assert.deepEqual(all.map(x=>x.id),['A','B','C']);
  const slabs=contents(f,'slab');
  const actualEdges=f.slab.surfaces.flatMap(s=>[s.outer,...s.holes]).map(q=>q.map(([x,z])=>new T.Vector3(x,0,z)));
  const active=[...f.group.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry').map(worldBox),...(F.floors[i+1]?members(F.floors[i+1],'transfer'):[])].filter(o=>o.top>f.y+.05&&o.bottom<f.y+2.30);
  const obstacles=active.map(o=>o.poly.map(pXZ));
  for(const b of all){
   const name=f.id+' core '+b.id;
   const route=b.points.map(([x,z])=>new T.Vector3(x,0,z));
   const [a,c]=shaftByName[b.id],dir=c.clone().sub(a).normalize(),n=new T.Vector3(dir.z,0,-dir.x);
   const mid=a.clone().lerp(c,.5),first=mid.clone().addScaledVector(n,.65);
   assert(route[0].distanceTo(first)<1e-8,name+' wrong landing');
   const spine=f.circulation.linkToWingC.map(([x,z])=>new T.Vector3(x,0,z));
   assert(spine.slice(1).some((p,i)=>pointSegmentDistance(route.at(-1),spine[i],p)<1e-8),name+' unjoined');
   // The approach from the wall face is solid and open across the door.
   for(const d of [-radius,0,radius]){
    const face=mid.clone().addScaledVector(n,.31).addScaledVector(dir,d);
    const land=first.clone().addScaledVector(dir,d);
    assert(hit(slabs,[face.x,face.z],f.y)&&hit(slabs,[land.x,land.z],f.y),name+' opening has no landing');
    assert(sweepDistance([[face,land]],obstacles)>.009,name+' blocked exit');
   }
   const spans=route.slice(1).map((p,j)=>[route[j],p]);
   const floorClear=sweepDistance(spans,actualEdges),bodyClear=sweepDistance(spans,obstacles);
   console.log(name,b.length.toFixed(2),'clearances',floorClear.toFixed(3),bodyClear.toFixed(3));
   assert(floorClear>=radius,name+' slab clearance '+floorClear);
   assert(bodyClear>=radius,name+' obstacle clearance '+bodyClear);
   close(b.length,spans.reduce((s,[a,b])=>s+a.distanceTo(b),0),1e-6);
   for(const [a,c] of spans){
    const count=Math.ceil(a.distanceTo(c)/.15);
    for(let j=0;j<=count;j++){
     const p=a.clone().lerp(c,j/count);
     assert(!active.some(o=>inside([p.x,p.z],points(o.poly))),name+' route inside modeled obstacle');
     assert(hit(slabs,[p.x,p.z],f.y),name+' no center support');
     for(let k=0;k<12;k++){
      const phi=k*Math.PI/6;
      assert(hit(slabs,[p.x+radius*Math.cos(phi),p.z+radius*Math.sin(phi)],f.y),name+' no footprint support');
     }
    }
   }
  }
 }
});

test('both grand lobby approaches stay on solid floor, with 2F/3F endpoints outside both open voids',()=>{
 const radius=.60, vec=([x,z])=>new T.Vector3(x,0,z), contains=(p,s)=>inside(p,s.outer)&&!s.holes.some(h=>inside(p,h));
 for(const f of F.floors){
  const routes=f.circulation?.lobbyApproaches??[];
  if(!['1F','2F','3F'].includes(f.id)){assert.equal(routes.length,0);continue;}
  const root=f.id==='1F',rays=contents(f,'slab');
  const span=r=>r.slice(1).map((b,i)=>[r[i],b]);
  const spine=span(f.circulation.linkToWingC.map(vec));
  const solid=f.slab.surfaces.flatMap(s=>[s.outer,...s.holes]).map(q=>q.map(vec));
  const blockers=f.group.children.filter(m=>m.isMesh&&m.geometry.type==='BoxGeometry').map(worldBox)
   .filter(o=>o.top>f.y+.05&&o.bottom<f.y+2.30).map(o=>o.poly.map(pXZ));
  assert.deepEqual(routes.map(r=>r.zoneId),[f.id+'-A',f.id+'-B']);
  assert.deepEqual(routes.map(r=>r.destination),root?['palace-lobby','retail-lobby']:['palace-perimeter','retail-mezzanine']);
  for(const route of routes){
   const p=route.points.map(vec), lines=span(p), end=route.points.at(-1), name=route.zoneId;
   assert(spine.some(([a,b])=>pointSegmentDistance(p[0],a,b)<1e-8),name+' not attached to spine');
   const zone=f.zones.find(z=>z.id===name);
   const opposite=f.zones.find(z=>z.id===routes.find(r=>r!==route).zoneId);
   assert(zone?.surfaces.some(s=>contains(end,s))&&!opposite.surfaces.some(s=>contains(end,s)),name+' misclassified destination');
   const edge=sweepDistance(lines,solid),body=sweepDistance(lines,blockers);
   assert(edge>=radius&&body>=radius,`${name}: slab-edge ${edge}, obstruction ${body}`);
   close(route.length,lines.reduce((s,[a,b])=>s+a.distanceTo(b),0),1e-6);
   for(const [a,b] of lines){
    const n=Math.ceil(a.distanceTo(b)/.15);assert(n>0);
    for(let i=0;i<=n;i++){
     const v=a.clone().lerp(b,i/n),q=[v.x,v.z];
     assert(!blockers.some(o=>inside(q,points(o))),name+' center inside solid obstacle');
     assert(hit(rays,q,f.y),name+' missing slab center');
     for(let k=0;k<12;k++){
      const t=k*Math.PI/6;
      assert(hit(rays,[v.x+radius*Math.cos(t),v.z+radius*Math.sin(t)],f.y),name+' missing slab across width');
     }
    }
   }
   console.log(name,route.length.toFixed(2),'floor/obstacle minima',edge.toFixed(3),body.toFixed(3));
  }
  if(!root) for(const voidPoly of [F.lobbyVoid,F.atrium]){
   const c=voidPoly.reduce((a,b)=>a.add(b),new T.Vector3()).divideScalar(voidPoly.length);
   assert(!hit(rays,[c.x,c.z],f.y),f.id+' lobby void filled');
  }
  const gold=f.routeGuide.children.filter(o=>o.material.color.getHex()===0xac5218);
  assert.equal(gold.length,routes.reduce((n,r)=>n+2*r.points.length-1,0));
  assert.equal(f.routeGuide.visible,false);
 }
});

test('B4–B1 guides join all four real thresholds to a shared schematic plan and enter three distinct zones',()=>{
 const radius=.6, vec=([x,z])=>new T.Vector3(x,0,z);
 const span=path=>path.slice(1).map((b,i)=>[path[i],b]);
 const shafts={A:F.coreA,B:F.coreB,C:F.coreC,D:F.liftLink};
 const names=[['配電 / UPS','冷凍機房','水務 / 泵房'],['停車區 A','停車區 B','停車區 C'],['停車區 A','停車區 B','停車區 C'],['VIP 停車','中央廚房','物流 / 洗衣']];
 for(const [i,f] of F.floors.entries()){
  const plan=f.basementCirculation;
  if(i>=4){assert.equal(plan,undefined);continue;}
  const slab=contents(f,'slab'),surfaces=f.slab.surfaces.flatMap(s=>[s.outer,...s.holes]).map(q=>q.map(vec));
  const solids=f.group.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry').map(worldBox)
   .filter(o=>o.top>f.y+.05&&o.bottom<f.y+2.30).map(o=>o.poly.map(pXZ));
  // Bounds make the 497-column check affordable without altering the distance.
  const blockerBounds=solids.map(q=>[points(q),Math.min(...q.map(p=>p.x)),Math.max(...q.map(p=>p.x)),Math.min(...q.map(p=>p.z)),Math.max(...q.map(p=>p.z))]);
  assert.equal(plan.checkedWidth,radius*2);
  assert.deepEqual(plan.coreBranches.map(b=>b.id),['A','B','C','D']);
  assert.deepEqual(plan.coreBranches.map(b=>b.joins),['spine','A','spine','spine']);
  assert.deepEqual(f.zones.map(z=>z.name),names[i]);
  assert.deepEqual(f.zones.map(z=>z.type),i===0?['service','service','service']:i===3?['parking','service','service']:['parking','parking','parking']);
  const tracks=[plan.spine,...plan.coreBranches,...plan.zoneApproaches];
  assert.deepEqual(plan.zoneApproaches.map(p=>p.zoneId),f.zones.map(z=>z.id));
  for(const track of tracks){
   const path=track.points.map(vec),lines=span(path);
   const tag=f.id+' '+(track.id??track.zoneId??'spine');
   const onPath=(p,t)=>span(t.points.map(vec)).some(([a,b])=>pointSegmentDistance(p,a,b)<1e-9);
   if(track.id){
    const q=shafts[track.id],u=q[1].clone().sub(q[0]).normalize(),n=new T.Vector3(u.z,0,-u.x);
    const mid=q[0].clone().lerp(q[1],.5);
    assert(path[0].distanceTo(mid.clone().addScaledVector(n,.65))<1e-8,tag+' wrong start');
    for(const dx of [-radius,0,radius]){
     const a=mid.clone().addScaledVector(n,.31).addScaledVector(u,dx),b=path[0].clone().addScaledVector(u,dx);
     assert(hit(slab,[a.x,a.z],f.y)&&hit(slab,[b.x,b.z],f.y),tag+' unsupported face');
     assert(sweepDistance([[a,b]],solids)>.009,tag+' obstructed face');
    }
    assert(onPath(path.at(-1),track.joins==='spine'?plan.spine:plan.coreBranches[0]),tag+' disconnected');
    if(track.id==='B'){
     const invalid=mid.clone().addScaledVector(n,5);
     assert(sweepDistance([[path[0],invalid]],solids)<radius,tag+' negative control: straight line near adjacent shaft');
    }
   }
   if(track.zoneId){
    assert(onPath(path[0],plan.spine),tag+' disconnected');
    const end=track.points.at(-1);
    const matched=f.zones.filter(z=>z.surfaces.some(s=>inside(end,s.outer)&&!s.holes.some(h=>inside(end,h))));
    assert.deepEqual(matched.map(z=>z.id),[track.zoneId],tag+' wrong destination');
    assert(hit(contents(f,'zone').filter(o=>o.userData.id===track.zoneId),end,f.y+.085),tag+' missing colored surface');
    assert(Math.min(...matched[0].surfaces.flatMap(s=>[s.outer,...s.holes]).flatMap(q=>edges(q.map(vec)).map(([a,b])=>pointSegmentDistance(path.at(-1),a,b))))>=radius);
   }
   const edge=sweepDistance(lines,surfaces),obstacle=sweepDistance(lines,solids);
   assert(edge>=radius&&obstacle>=radius,`${tag}: edge ${edge}, obstacles ${obstacle}`);
   close(track.length,lines.reduce((s,[a,b])=>s+a.distanceTo(b),0),1e-6);
   for(const [a,b] of lines){
    const k=Math.ceil(a.distanceTo(b)/.15);assert(k>0,tag+' empty segment');
    for(let j=0;j<=k;j++){
     const p=a.clone().lerp(b,j/k);
     assert(!blockerBounds.some(([q,x0,x1,z0,z1])=>p.x>=x0&&p.x<=x1&&p.z>=z0&&p.z<=z1&&inside([p.x,p.z],q)),tag+' in obstruction');
     assert(hit(slab,[p.x,p.z],f.y),tag+' unsupported center');
     for(let l=0;l<12;l++){
      const t=l*Math.PI/6;
      assert(hit(slab,[p.x+radius*Math.cos(t),p.z+radius*Math.sin(t)],f.y),tag+' unsupported rim');
     }
    }
   }
   console.log(tag,track.length.toFixed(2),'floor/obstacle minima',edge.toFixed(3),obstacle.toFixed(3));
  }
  assert.equal(f.routeGuide.visible,false);
  assert(f.routeGuide.children.every(o=>o.material.transparent&&o.renderOrder===20),f.id+' guide must draw over translucent zones');
  for(const [hex,tracks] of [[0x00645d,[plan.spine]],[0x8850b8,plan.coreBranches],[0xac5218,plan.zoneApproaches]]){
   assert.equal(f.routeGuide.children.filter(o=>o.material.color.getHex()===hex).length,tracks.reduce((n,r)=>n+2*r.points.length-1,0));
  }
 }
});

test('4–8F program approaches reach solid named zones with 1.2 m continuous clearance',()=>{
 const radius=.6, vec=([x,z])=>new T.Vector3(x,0,z), spans=p=>p.slice(1).map((v,i)=>[p[i],v]);
 const inSurface=(p,s)=>inside(p,s.outer)&&!s.holes.some(h=>inside(p,h));
 const names={
  '4F':['國標舞廳','景觀餐廳','第一空中花園'],'5F':['俱樂部','景觀客房'],
  '6F':['圖書館 / 博物館','景觀客房'],'7F':['藝術博物館','景觀客房'],'8F':['藝術沙龍','景觀客房']
 };
 for(const [i,f] of F.floors.entries()){
  const routes=f.circulation?.programApproaches??[];
  if(!Object.hasOwn(names,f.id)){if(!['9F','10F','11F'].includes(f.id))assert.equal(routes.length,0);continue;}
  const hits=contents(f,'slab'),localBoxes=f.group.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry').map(worldBox);
  const above=F.floors[i+1]?members(F.floors[i+1],'transfer'):[];
  const obstacles=[...localBoxes,...above].filter(o=>o.top>f.y+.05&&o.bottom<f.y+2.30).map(o=>o.poly.map(pXZ));
  const edges=f.slab.surfaces.flatMap(s=>[s.outer,...s.holes]).map(r=>r.map(vec));
  const spine=spans(f.circulation.linkToWingC.map(vec));
  assert.deepEqual(routes.map(r=>f.zones.find(z=>z.id===r.zoneId)?.name),names[f.id]);
  for(const route of routes){
   const id=route.zoneId,zone=f.zones.find(z=>z.id===id);
   const pathway=route.points.map(vec),lines=spans(pathway);
   const end=route.points.at(-1);
   assert(spine.some(([a,b])=>pointSegmentDistance(pathway[0],a,b)<1e-8),id+' disconnected');
   assert(zone.surfaces.some(s=>inSurface(end,s)),id+' endpoint not in the destination');
   const edge=sweepDistance(lines,edges),obstruction=sweepDistance(lines,obstacles);
   assert(edge>=radius&&obstruction>=radius,`${id}: ${edge} floor, ${obstruction} obstacle`);
   close(route.length,lines.reduce((n,[a,b])=>n+a.distanceTo(b),0),1e-8);
   for(const [a,b] of lines){
    const n=Math.ceil(a.distanceTo(b)/.15);assert(n>0);
    for(let j=0;j<=n;j++){
     const p=a.clone().lerp(b,j/n);
     assert(!obstacles.some(o=>inside([p.x,p.z],points(o))),id+' inside body-height obstruction');
     assert(hit(hits,[p.x,p.z],f.y),id+' center not supported');
     for(let k=0;k<12;k++){
      const t=k*Math.PI/6;
      assert(hit(hits,[p.x+radius*Math.cos(t),p.z+radius*Math.sin(t)],f.y),id+' edge not supported');
     }
    }
   }
   if((f.id==='5F'||f.id==='7F')&&id.endsWith('-A')){
    const label=vec(zone.label),straight=[pathway[0],label];
    assert.equal(sweepDistance([straight],edges),0,id+' straight control must cross void');
    assert(Array.from({length:19},(_,j)=>straight[0].clone().lerp(label,(j+1)/20)).some(v=>!hit(hits,[v.x,v.z],f.y)));
   }
   console.log(id,route.length.toFixed(2),'program minima',edge.toFixed(3),obstruction.toFixed(3));
  }
  assert.equal(f.routeGuide.children.filter(o=>o.material.color.getHex()===0xac5218).length,routes.reduce((n,r)=>n+2*r.points.length-1,0));
  assert.equal(f.routeGuide.visible,false);
 }
});

test('9–11F routes join the existing circulation network and keep water, bar and shaft out of the route',()=>{
 const span=r=>r.slice(1).map((b,i)=>[r[i],b]);
 const V=([x,z])=>new T.Vector3(x,0,z), radius=.6;
 const labels={
  '9F':['私人俱樂部','豪華套房'],'10F':['皇家套房','行政套房'],
  '11F':['第二空中花園','無邊泳池外圍','Sky Bar 外側']
 };
 for(const [i,f] of F.floors.entries()){
  if(!Object.hasOwn(labels,f.id))continue;
  const routes=f.circulation.programApproaches;
  const zones=Object.fromEntries(f.zones.map(z=>[z.id,z]));
  const slab=contents(f,'slab');
  const boundary=f.slab.surfaces.flatMap(s=>[s.outer,...s.holes]).map(p=>p.map(V));
  const boxes=f.group.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry')
   .map(o=>({...worldBox(o),volume:o.userData.programVolume}));
  const overhead=F.floors[i+1]?members(F.floors[i+1],'transfer'):[];
  const obstacles=[...boxes,...overhead].filter(o=>o.top>f.y+.05&&o.bottom<f.y+2.30)
   .map(o=>o.poly.map(pXZ));
  const spine=span(f.circulation.linkToWingC.map(V));
  const core=f.circulation.coreBranches.find(b=>b.id==='C');
  const corePath=span(core.points.map(V));
  const connected=(p,lines)=>lines.some(([a,b])=>pointSegmentDistance(p,a,b)<1e-8);
  assert.deepEqual(routes.map(r=>r.name??zones[r.zoneId].name),labels[f.id]);
  if(f.id==='11F'){
   assert.deepEqual(routes.map(r=>r.destination),[undefined,'pool-perimeter','bar-exterior']);
   assert.deepEqual(routes.map(r=>r.joins),[undefined,'C','C']);
   assert(connected(V(core.points.at(-1)),spine),'11F core branch is disconnected from spine');
  }
  for(const r of routes){
   const id=f.id+' '+(r.destination??zones[r.zoneId].name);
   const path=r.points.map(V),lines=span(path),end=r.points.at(-1);
   assert(connected(path[0],r.joins==='C'?corePath:spine),id+' disconnected');
   const edge=sweepDistance(lines,boundary),body=sweepDistance(lines,obstacles);
   assert(edge>=radius&&body>=radius,`${id}: slab ${edge}, obstruction ${body}`);
   close(r.length,lines.reduce((s,[a,b])=>s+a.distanceTo(b),0),1e-6);
   const zone=zones[r.zoneId];
   if(r.destination!=='bar-exterior')
    assert(zone.surfaces.some(s=>inside(end,s.outer)&&!s.holes.some(h=>inside(end,h))),id+' missed zone');
   if(r.destination){
    const volume=boxes.find(o=>o.volume===(r.destination==='pool-perimeter'?'pool':'bar')).poly.map(pXZ);
    const clearance=Math.min(...edges(volume).map(([a,b])=>pointSegmentDistance(path.at(-1),a,b)));
    assert(!inside(end,points(volume))&&clearance>=radius&&clearance<=1.25,id+' missed outside target');
    if(r.destination==='pool-perimeter'){
     const label=V(zone.label);
     assert(inside(zone.label,points(volume)),id+' existing zone label must not be used as the endpoint');
     assert.equal(sweepDistance([[V(core.points.at(-1)),label]],[volume]),0,id+' straight route into pool is a negative control');
    }
   }
   for(const [a,b] of lines){
    const count=Math.ceil(a.distanceTo(b)/.15);assert(count>0,id+' zero segment');
    for(let j=0;j<=count;j++){
     const p=a.clone().lerp(b,j/count),q=[p.x,p.z];
     assert(hit(slab,q,f.y)&&!obstacles.some(o=>inside(q,points(o))),id+' unsupported or obstructed center');
     for(let k=0;k<12;k++){
      const t=k*Math.PI/6;
      assert(hit(slab,[p.x+radius*Math.cos(t),p.z+radius*Math.sin(t)],f.y),id+' unsupported rim');
     }
    }
   }
   console.log(id,r.length.toFixed(2),'slab and obstruction',edge.toFixed(3),body.toFixed(3));
  }
  assert.equal(f.routeGuide.children.filter(o=>o.material.color.getHex()===0xac5218).length,
   routes.reduce((n,r)=>n+2*r.points.length-1,0));
  assert.equal(f.routeGuide.visible,false);
 }
});
