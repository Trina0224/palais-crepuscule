import {studyDeluxe,supportedArea,topPolygons,boundsXZ} from './deluxe-footprint-6f.mjs';
import {unionArea6F} from './chase-check-6f.mjs';
const eps=1e-6;
const gather=(g,p)=>{const a=[];g.traverse(m=>{if(m.isMesh&&p(m))a.push(m);});return a;};
const rectangle=([a,b,c,d])=>[[a,c],[b,c],[b,d],[a,d]];
const area=r=>(r[1]-r[0])*(r[3]-r[2]);
const positive=(a,b,k)=>Math.min(a[k+1],b[k+1])-Math.max(a[k],b[k])>eps;
const overlaps=(a,b)=>positive(a,b,0)&&positive(a,b,2);
export function studyEastReturn(T,inputs){
 const {native,lower,receiving,guest,section,bath,legacy,legacyTrim,coreSpec}=inputs;
 const {y,eastInfill,measurements}=studyDeluxe(T,inputs);
 const floor=native.children.find(o=>o.userData.floor==='6F');
 const coreSlabs=gather(floor,o=>o.userData.core==='slab'),baySlabs=gather(receiving.bay,o=>o.userData.receivingRole==='slab');
 const lowerSlabs=gather(lower,o=>(o.userData.core??o.userData.pilot)==='slab');
 const bounds=o=>new T.Box3().setFromObject(o,true);
 const coreEast=Math.max(...coreSlabs.map(o=>bounds(o).max.x));
 const current=topPolygons(T,[...coreSlabs,...baySlabs],y);
 const lowerLive=topPolygons(T,lowerSlabs,section.base);
 const full=[...current,rectangle(eastInfill.rect)];
 const guards=gather(receiving.bay,o=>o.userData.receivingRole==='edge-guard');
 const eastGuard=guards.map(bounds).find(b=>b.max.x-b.min.x<.20&&Math.abs(b.max.x-eastInfill.rect[0])<1e-5);
 if(!eastGuard||Math.abs(coreEast-16.25)>1e-5)throw Error('East return base anchors changed');
 const clearance=1.20, x=17.60,z=-.80, h=clearance/2;
 const start=guest.userData.centerline[0][0], finish=1.20;
 const sweeps=[[start,x+h,z-h,z+h],[x-h,x+h,z-h,finish]];
 const hypotheticalSolids=[...guards,...gather(native,o=>!['slab','route','route-joint','sill','room-interface'].includes(o.userData.core)&&!!o.userData.core),
   ...gather(guest,o=>['jamb','header','room-wall'].includes(o.userData.guestEntryRole)||o.userData.guestFitRole==='solid')];
 const interior=measurements[0].rect;
 const protectedAreas=[...guards.map(o=>boundsXZ(bounds(o))),...receiving.root.userData.sweep,[bath.chase.west,bath.chase.east,bath.chase.north,bath.chase.south]];
 const clipEntry=[x-h,x+h,interior[2],finish];
 const partition=section.partition;
 const diagnostic=sweeps.map(r=>{
  const headroom=2.15,blocked=hypotheticalSolids.filter(o=>{const b=bounds(o);return b.min.y<y+headroom-eps&&b.max.y>y+.03&&overlaps(r,boundsXZ(b));});
  return {rect:r,area:area(r),modeled:supportedArea(current,r),evenWithInfill:supportedArea(full,r),
    lowerUnderlay:supportedArea(lowerLive,r),blockers:blocked.map(o=>o.userData.receivingRole??o.userData.core??o.userData.guestEntryRole??o.userData.guestFitRole)};
 });
 const floorSplit=[interior[0],interior[1],Math.max(interior[2],eastGuard.min.z),Math.min(interior[3],eastGuard.max.z)];
 const northOpening=Math.max(0,Math.min(interior[3],eastGuard.min.z)-interior[2]);
 const southOpening=Math.max(0,interior[3]-Math.max(interior[2],eastGuard.max.z));
 const usableTotal=supportedArea(full,interior,protectedAreas);
 const corridorDebit=supportedArea(full,clipEntry,protectedAreas);
 const unswept=usableTotal-corridorDebit;
 // A partial-height guard is a circulation barrier, not an occupiable room
 // partition. It divides the two pieces; uniting their areas is only a cap.
 const guardedMainRight=[eastGuard.max.x,interior[1],floorSplit[2],floorSplit[3]];
 const reserve=[bath.chase.west,bath.chase.east,bath.chase.north,bath.chase.south];
 const sameHeightLegacy=[...new Set(legacy.flatMap(g=>gather(g,()=>true)))].map(m=>{
   const p=topPolygons(T,[m],y);return {mesh:m,top:p,area:unionArea6F(p)};
 }).filter(m=>m.area>eps);
 const belongs=(o,group)=>{for(;o;o=o.parent)if(o===group)return true;return false;};
 const band=({mesh:m})=>{
   const p=m.geometry.parameters??{};
   return belongs(m,legacyTrim)&&m.geometry.type==='BoxGeometry'&&Math.abs(p.depth-.72)<eps&&Math.abs(p.height-.32)<eps;
 };
 const bands=sameHeightLegacy.filter(band),unresolved=sameHeightLegacy.filter(o=>!band(o));
 const doorwayWall=[eastInfill.rect[0],eastInfill.rect[1],interior[2],interior[2]+partition];
 const exceptWithWall=supportedArea(full,interior,[...protectedAreas,clipEntry,doorwayWall]);
 const alternate5=measurements.map((m,i)=>{
  const s=section.rooms[i],x=section.landing.door,rw=section.routeWidth/2;
  const access=[[x-rw,x+rw,section.landing.z1,s.door+rw],[x-rw,16,s.door-rw,s.door+rw]];
  const lowerSolids=gather(lower,o=>!!o.userData.pilot&&!['slab','route'].includes(o.userData.pilot));
  return {room:s.id,nextDatum:section.base,net:m.nominalNet,existingSupport:supportedArea(lowerLive,m.rect),
    opening:section.doorWidth,access:access.map(r=>({area:area(r),support:supportedArea(lowerLive,r),
    blockers:lowerSolids.filter(o=>{const b=bounds(o);return b.min.y<section.base+2.15-eps&&b.max.y>section.base+.03&&overlaps(r,boundsXZ(b));}).map(o=>o.userData.pilot)}))};
 });
 return {y,clearance,alternativesAtSameLevel:{
   registered:[{id:'elevator core',kind:'protected circulation',top:unionArea6F(topPolygons(T,coreSlabs,y))},{id:'C receiving bay',kind:'existing study; not Deluxe',top:unionArea6F(topPolygons(T,baySlabs,y))}],
   legacyTrimBands:{count:bands.length,depth:.72,union:unionArea6F(bands.flatMap(m=>m.top))},
   unresolvedLegacyTop:unionArea6F(unresolved.flatMap(m=>m.top)),
   lowerTrialAt6F:unionArea6F(topPolygons(T,lowerSlabs,y))},
   cap:{total:usableTotal,afterEntrySleeve:unswept,remainingMargin:unswept-65,
     afterEntryAndSamplePartition:exceptWithWall,northOpening,southOpening,
     eastOnlyCeiling:area(eastInfill.rect),guardedEastStrip:area(guardedMainRight)},
   diagnostic,chase:supportedArea(current,reserve),alternative5:alternate5,
   shafts:coreSpec.shafts.map(s=>({id:s.id,support:supportedArea(current,[s.west,s.east,s.north,s.front])})),
   status:diagnostic.some(d=>d.evenWithInfill+eps<d.area||d.blockers.length)||Math.max(northOpening,southOpening)<clearance-eps?'no-fit-preserving-current-solids':'requires-further-gates'};
}
