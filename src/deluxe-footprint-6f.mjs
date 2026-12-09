import {unionArea6F} from './chase-check-6f.mjs';

const eps=1e-7;
export const boundsXZ=box=>[box.min.x,box.max.x,box.min.z,box.max.z];

export function topPolygons(T,meshes,y){
 const polygons=[];
 for(const mesh of new Set(meshes)){
  mesh.updateWorldMatrix(true,false);
  const attr=mesh.geometry.attributes.position,index=mesh.geometry.index;
  const at=i=>new T.Vector3().fromBufferAttribute(attr,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
  for(let i=0;i<(index?.count??attr.count);i+=3){
   const [a,b,c]=[at(i),at(i+1),at(i+2)];
   if([a,b,c].some(v=>Math.abs(v.y-y)>2e-6))continue;
   if(new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a)).y<=eps)continue;
   polygons.push([a,b,c].map(v=>[v.x,v.z]));
  }
 }
 return polygons;
}
function clip(p,k,x,sign){
 const out=[];
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],d=(a[k]-x)*sign,e=(b[k]-x)*sign;
  if(d>=0)out.push(a);
  if((d>=0)!==(e>=0)){
   const t=d/(d-e);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
  }
 }
 return out;
}
const flatIn=(p,x,z)=>p[0]<x&&x<p[1]&&p[2]<z&&z<p[3];

export function supportedArea(polys,box,exclude=[]){
 const [a,b,c,d]=box;
 if(b<=a||d<=c)return 0;
 // Partition only at exclusion edges; no sampling or double counting near
 // intersections. The midpoint is used to classify a constant-membership cell.
 const axis=(lo,hi,i)=>[...new Set([lo,hi,...exclude.flatMap(e=>[e[i],e[i+1]]).filter(t=>lo<t&&t<hi)])].sort((x,y)=>x-y);
 const X=axis(a,b,0),Z=axis(c,d,2);let area=0;
 for(let i=1;i<X.length;i++)for(let j=1;j<Z.length;j++){
  const [u,v,s,t]=[X[i-1],X[i],Z[j-1],Z[j]];
  if(exclude.some(e=>flatIn(e,(u+v)/2,(s+t)/2)))continue;
  const pieces=polys.map(p=>[[0,u,1],[0,v,-1],[1,s,1],[1,t,-1]]
     .reduce((poly,[k,x,sign])=>clip(poly,k,x,sign),p)).filter(p=>p.length>=3);
  area+=unionArea6F(pieces);
 }
 return area;
}

export function studyDeluxe(T,{native,lower,receiving,guest,legacy,block,section,bath,extra=[]}){
 const meshes=(root,fn)=>{const out=[];root.traverse(o=>{if(o.isMesh&&fn(o))out.push(o);});return out;};
 const y=receiving.root.userData.datum, floor=native.children.find(o=>o.userData.floor==='6F');
 if(y!==24.5||floor?.userData.datum!==y||guest.userData.datum!==y)throw Error('Wrong native datum');
 const groups=[...new Set([receiving.bay,...extra])].filter(g=>g?.userData.native6F==='receiving'&&g.userData.datum===y);
 const bays=groups.flatMap(g=>meshes(g,o=>o.userData.receivingRole==='slab'));
 const core=meshes(floor,o=>o.userData.core==='slab');
 const approved=topPolygons(T,[...bays,...core],y);
 const extent=new T.Box3().setFromObject(block,true);
 const b=o=>new T.Box3().setFromObject(o,true);
 const seam=section.rooms[0].z0;
 const wing=[extent.min.x+section.skin,extent.max.x-section.skin,seam,extent.max.z-section.skin];
 const reserve=[bath.chase.west,bath.chase.east,bath.chase.north,bath.chase.south];
 const guards=groups.flatMap(g=>meshes(g,o=>o.userData.receivingRole==='edge-guard')).map(o=>boundsXZ(b(o)));
 const service=receiving.root.userData.sweep;
 const blocked=[...service,...guards,reserve];
 const legacyTops=topPolygons(T,legacy.flatMap(g=>meshes(g,()=>true)),y);
 const floorSolids=[...groups.flatMap(g=>meshes(g,o=>o.userData.receivingRole==='edge-guard')),
    ...meshes(guest,o=>['jamb','header','room-wall'].includes(o.userData.guestEntryRole)||o.userData.guestFitRole==='solid')];
 const rectArea=([a,b,c,d])=>(b-a)*(d-c);
 const collision=(rect,mesh)=>{const v=b(mesh);return v.min.y<y+2.15&&v.max.y>y+.03&&[0,2].every(i=>Math.min(rect[i+1],boundsXZ(v)[i+1])-Math.max(rect[i],boundsXZ(v)[i])>eps);};
 const measurements=section.rooms.map(r=>{
   const h=section.partition/2, rect=[section.roomWest+h,section.roomEast-h,r.z0+h,r.z1-h];
   // Trace from the existing guest branch level. Extensions beyond its end
   // are diagnostic sweeps only, with no walkability or walls changed.
   const east=17.90, gZ=guest.userData.centerline[1][1], hRoute=.60;
   // The east branch already serves the current room. To get to a possible
   // C-02 entrance, trace a south turn at its proposed (not existing) X.
   const path=[[guest.userData.independentBranch[0],east+hRoute,gZ-hRoute,gZ+hRoute],
     ...(r===section.rooms[0]?[]:[[east-hRoute,east+hRoute,gZ-hRoute,r.door+hRoute]])];
   return {template:r.id,rect,nominalNet:rectArea(rect),sameLevelSupport:supportedArea(approved,rect),
     afterProtected:supportedArea(approved,rect,blocked),guardHits:floorSolids.filter(o=>o.userData.receivingRole==='edge-guard'&&collision(rect,o)).length,
     path:path.map(s=>({sweep:s,area:rectArea(s),support:supportedArea(approved,s),protectedSupport:supportedArea(approved,s,blocked),
       solidHits:floorSolids.filter(o=>collision(s,o)).length}))};
 });
 const upper=supportedArea(approved,wing), remaining=supportedArea(approved,wing,blocked);
 const grossBay=supportedArea(topPolygons(T,bays,y),wing);
 const currentEast=bays.length?Math.max(...bays.map(o=>b(o).max.x)):wing[0];
 const first=measurements[0],eastStudy=[currentEast,first.rect[1],first.rect[2],first.rect[3]];
 const ground=topPolygons(T,meshes(lower,o=>(o.userData.pilot??o.userData.core)==='slab'),section.base);
 const eastStudyArea=Math.max(0,currentEast<eastStudy[1]?rectArea(eastStudy):0);
 const eastGuard=guards.find(v=>Math.abs(v[1]-currentEast)<1e-6&&v[1]-v[0]<.2);
 const eastInfill={rect:eastStudy,area:eastStudyArea,model5FUnderlay:supportedArea(ground,eastStudy),
    existingNorthEndBypass:eastGuard?eastGuard[2]-seam:null,
    upperAfterProtectedIfSpanned:first.afterProtected+eastStudyArea};
 const shellTop=supportedArea(topPolygons(T,[block],y),wing);
 // The private study cannot retire common lobby/shaft/service space. It fails
 // even before deductions; thinner exclusions cannot reverse the decision.
 return {y,wing,threshold:65,grossBay,upper,remaining,
   northCoreSupply:supportedArea(topPolygons(T,core,y),[extent.min.x,extent.max.x,extent.min.z,seam]),
   opaqueShellExtent:[extent.min.y,extent.max.y],shellTop,legacyCoincidentUpperFaces:supportedArea(legacyTops,wing),
   reserveCoverage:supportedArea(approved,reserve),measurements,eastInfill,
   status:upper<65-eps?'no-fit-current-modeled-support':'requires-full-geometry-gates'};
}
