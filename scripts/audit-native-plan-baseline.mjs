// Read-only dual-tree audit of the pinned release. No view toggle or deployment side effects.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
const BASE='33ac7883cab28fcd725dcfdff3b64fccfe1c909a';
const bytes=Buffer.from(execFileSync('git',['show',BASE+':worker.js'],{cwd:new URL('../',import.meta.url),maxBuffer:600000}));
const sha=createHash('sha256').update(bytes).digest('hex');
assert.equal(sha,'ad90efaeb3c90cd19b42c637a260f4554f9ddbf2fcdcb160d1f558158051f571');
const {default:worker}=await import('data:text/javascript;base64,'+bytes.toString('base64'));
const h=await worker.fetch(new Request('https://palais-audit.test')).text();
const range=(start,end)=>{const a=h.indexOf(start),b=h.indexOf(end,a+start.length);assert(a>=0&&b>a);return h.slice(a,b);};
const fake=new Proxy({}, {get:()=>()=>{},set:()=>true});
const document={createElement:()=>({getContext:()=>fake})};
const v=new Function('T','document',`const scene=new T.Scene();${range('const mat=','function view(p,t)')}
${range('/* v0.14 schematic','const overlay=')}
 return {scene,mainMass,wing1,wing1Trim,wing1ArrivalBlock,hotelRearFacade,podium,podiumDetail,CX,CZ,floors,S,bPoly,lobbyVoid,atrium,meshSectionXZ,
 buildHotelArrival1F,buildHotelGrandSpecimen,hotelArrival1FSpec,grandArrivalSpec,lobby1FSpec,reception1FSpec,
 buildPalaceLobby1F,addPalaceReception1F,makePalaceReceptionWalk1F,buildRetailArrival1F,retailArrival1FSpec,buildRetailReceiving2F,
 buildWestRetailGallery2F,prepareWestRetailWalk2F,buildWestFragranceAtelier2F,prepareWestFragranceWalk2F,buildRetailStair1F2F,retailStairSpec};`)(T,document);
const {scene,wing1,podium}=v;
scene.updateMatrixWorld(true);
const envelopeMeshes=[];for(const parent of [v.mainMass,podium])parent.traverse(o=>{if(o.isMesh)envelopeMeshes.push(o);});
const side=v.buildHotelArrival1F(T,wing1,v.wing1ArrivalBlock,v.hotelRearFacade,scene.children,v.hotelArrival1FSpec,v.lobby1FSpec,v.reception1FSpec,v.buildPalaceLobby1F,v.addPalaceReception1F,v.makePalaceReceptionWalk1F);
v.buildHotelGrandSpecimen(T,{scene,wing:wing1,wingTrim:v.wing1Trim,side}).install();
const retail=v.buildRetailArrival1F(T,scene,podium,v.podiumDetail,v.retailArrival1FSpec,document);
const sector=v.buildRetailReceiving2F(T),jewelry=v.buildWestRetailGallery2F(T,sector),west=v.prepareWestRetailWalk2F(T,jewelry,document);
const scent=v.buildWestFragranceAtelier2F(T,sector),east=v.prepareWestFragranceWalk2F(T,scent,document);
const stair=v.buildRetailStair1F2F(T,retail,sector,v.retailStairSpec,{domain:(x,z)=>west.domain(x,z)||east.domain(x,z)});
stair.oldWall.visible=false;stair.oldSign.visible=false;
scene.add(sector.root,jewelry.root,scent.root,stair.root);scene.updateMatrixWorld(true);
const bounds=ps=>ps.length?[Math.min(...ps.map(x=>x[0])),Math.max(...ps.map(x=>x[0])),Math.min(...ps.map(x=>x[1])),Math.max(...ps.map(x=>x[1]))]:null;
const rounded=(a,n=3)=>a==null?null:a.map(x=>+x.toFixed(n));
const domainMeshes=f=>f.group.children.filter(o=>o.userData.surface==='slab');
const rc=new T.Raycaster(),down=new T.Vector3(0,-1,0);
const hit=(xz,y,meshes)=>{rc.set(new T.Vector3(xz[0],y+.17,xz[1]),down);rc.far=.23;return rc.intersectObjects(meshes,false).length>0;};
const displayFloors=['B1','1F','2F','3F','4F','5F','8F','9F','11F'];
const levels=displayFloors.map(id=>{
 const f=v.floors.find(q=>q.id===id);
 const old=domainMeshes(f).flatMap(o=>{o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().translate(o.position);return [[b.min.x,b.min.z],[b.max.x,b.max.z]];});
 const section=envelopeMeshes.flatMap(o=>v.meshSectionXZ(o,f.y+.025)).flat();
 return {id,y:f.y,plan:rounded(bounds(old)),planMapped:rounded(bounds(old.map(p=>p.map(x=>x/v.S)))),
  outerMassSection:rounded(bounds(section)),roofBelowSample:section.length?undefined:rounded(bounds(envelopeMeshes.flatMap(o=>v.meshSectionXZ(o,f.y-.025)).flat())),planNetArea:+f.slab.netArea.toFixed(3)};
});
const f2=v.floors.find(f=>f.id==='2F'),f3=v.floors.find(f=>f.id==='3F');
const center=[v.CX,v.CZ];
const rads=v.bPoly.map(p=>Math.hypot(p.x-center[0]*v.S,p.z-center[1]*v.S));
const retailSupport=[];
for(let i=0;i<192;i++){
 const a=(i+.5)*2*Math.PI/192,r=8.60;
 const q=[center[0]+r*Math.cos(a),center[1]+r*Math.sin(a)];
 retailSupport.push({plan:hit(q.map(x=>x*v.S),f2.y,domainMeshes(f2)),native:hit(q,f2.y,[sector.floor]),walk:stair.position(q[0]-center[0],q[1]-center[1],6)===6});
}
const count=(pred)=>retailSupport.filter(pred).length;
const lobbyCenter=v.lobbyVoid.reduce((a,p)=>[a[0]+p.x/v.S/v.lobbyVoid.length,a[1]+p.z/v.S/v.lobbyVoid.length],[0,0]);
const retailCenter=center;
for(const xy of [lobbyCenter,retailCenter])for(const f of [f2,f3])assert(!hit(xy.map(x=>x*v.S),f.y,domainMeshes(f)));
const hotelPlan=[-105/3,-55/3,-30/3,-9/3],hotelReal=side.profile.floor;
const area=([x,X,z,Z])=>(X-x)*(Z-z);
const overlap=area([Math.max(hotelPlan[0],hotelReal[0]),Math.min(hotelPlan[1],hotelReal[1]),Math.max(hotelPlan[2],hotelReal[2]),Math.min(hotelPlan[3],hotelReal[3])]);
const toWorld=(x,z)=>{const q=wing1.localToWorld(new T.Vector3(x,0,z));return [q.x,q.z];};
const opens=v.hotelArrival1FSpec.opening;
const portal=v.grandArrivalSpec.portal;
const door=[
 {id:'hotel-main',center:toWorld((portal[0]+portal[1])/2,18),clear:[portal[1]-portal[0],v.grandArrivalSpec.portalHead]},
 {id:'hotel-side',center:toWorld((opens[0]+opens[1])/2,opens[2]),clear:[opens[1]-opens[0],v.hotelArrival1FSpec.head]},
 {id:'retail',center:[center[0],center[1]+v.retailArrival1FSpec.radius],shellOpening:[2*v.retailArrival1FSpec.radius*Math.sin(6*Math.PI/v.retailArrival1FSpec.segments),v.retailArrival1FSpec.head]},
].map(o=>({...o,center:rounded(o.center),clear:o.clear?rounded(o.clear):undefined,shellOpening:o.shellOpening?rounded(o.shellOpening):undefined}));
// Stand-height doorway markers must be on the native passage, not on a rim or
// an outline in the right direction. Probe actual visible triangles at the
// marker, in both travel directions. Positive support is independent of walls.
const present=[];
scene.traverseVisible(o=>{
 if(!o.isMesh||o===stair.guide||o.name.includes('inlay')||o.name.includes('orientation'))return;
 const g=o.geometry;
 if(!g.attributes.position?.count)return;
 g.computeBoundingBox();present.push([o,g.boundingBox.clone().applyMatrix4(o.matrixWorld)]);
});
const ray=(A,B)=>{
 const d=B.clone().sub(A),zone=new T.Box3().setFromPoints([A,B]).expandByScalar(1e-5);
 return new T.Raycaster(A,d.clone().normalize(),0,d.length()).intersectObjects(
   present.filter(x=>x[1].intersectsBox(zone)).map(x=>x[0]),false);
};
const vxy=(x,y,z)=>new T.Vector3(x,y,z);
const worldBasis=(dir)=>wing1.localToWorld(vxy(0,0,dir)).sub(wing1.localToWorld(vxy(0,0,0))).normalize();
const normals=[worldBasis(-1),worldBasis(1),vxy(0,0,-1)];
const meshMarkerProof=door.map(({id,center:[x,z]},i)=>{
 const m=vxy(x,0,z),f=normals[i],l=vxy(f.z,0,-f.x);
 const p=(w,d,h)=>m.clone().addScaledVector(l,w).addScaledVector(f,d).add(vxy(0,h,0));
 let clearance=0,support=0;
 for(const w of [-.60,-.30,0,.30,.60]){
  for(const y of [.05,.60,1.65,2.10]){
   const a=p(w,-.26,y),b=p(w,.26,y);
   assert(!ray(a,b).length&&!ray(b,a).length,id+' blocked real threshold');clearance+=2;
  }
  for(const d of [-.22,0,.22]){
   assert(ray(p(w,d,.015),p(w,d,-.027)).some(h=>Math.abs(h.point.y)<.002),id+' lacks support at marker');support++;
  }
 }
 return {id,clearance,support};
});
// Match what Three actually draws: a cap cloned from a full cylinder is not
// permission to use all its hidden indexed faces in 1F walls.
function renderedSegments(o,height){
 const g=o.geometry,idx=g.index,p=g.attributes.position,n=idx?.count??p.count;
 const groups=Array.isArray(o.material)?g.groups.filter(q=>o.material[q.materialIndex]?.visible!==false&&o.material[q.materialIndex]):[{start:0,count:n}];
 if(!Array.isArray(o.material)&&o.material?.visible===false)return [];
 const result=[];
 const at=i=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);
 for(const q of groups){
  const from=Math.max(q.start,g.drawRange.start),end=Math.min(q.start+q.count,g.drawRange.start+g.drawRange.count,n);
  for(let j=from;j+2<end;j+=3){
   const vv=[at(j),at(j+1),at(j+2)],out=[];
   for(let k=0;k<3;k++){
    const a=vv[k],b=vv[(k+1)%3];
    if((a.y<height)!==(b.y<height)){
     const x=a.clone().lerp(b,(height-a.y)/(b.y-a.y));out.push([x.x,x.z]);
    }
   }
   if(out.length===2&&Math.hypot(out[0][0]-out[1][0],out[0][1]-out[1][1])>1e-5)result.push(out);
  }
 }
 return result;
}
const cap=retail.skin.getObjectByName('Unchanged original podium top disc');
assert(cap&&cap.geometry.drawRange.start>0);
const capFalseWall={rawLegacySegments:v.meshSectionXZ(cap,1.65).length,renderedSegments:renderedSegments(cap,1.65).length};
assert(capFalseWall.rawLegacySegments>=112&&capFalseWall.renderedSegments===0);
const anchor={base:BASE,sha256:sha,scaleRaw:v.S,legacyDoorModeButtons:['walkHotelGrand1F','walkHotelArrival1F','walkRetailArrival1F'],
 levels,circle:{center:rounded(center,6),planRawRadius:rounded([rads[0]])[0],normalizedRadius:15.2,nativeRadius:retail.original.geometry.parameters.radiusTop},
 native2F:{sampleRadius:8.60,count:192,planSupport:count(q=>q.plan),actualReceivingSupport:count(q=>q.native),actualWalk:count(q=>q.walk),planClaimsNativeDoesNot:count(q=>q.plan&&!q.native)},
 voidComparison:{hotelPlanArea:+area(hotelPlan).toFixed(3),actualReceptionFootprintArea:+area(hotelReal).toFixed(3),overlap:+overlap.toFixed(3),
  approximateExtentOnSameWingAxes:rounded(hotelPlan),actualExtentOnSameWingAxes:rounded(hotelReal),oldHoleCenter:rounded(lobbyCenter),actual2FRetailHoleRadius:sector.bounds.inner,old2F3FNoSlabAtBothCenters:true},
 threshold:door,meshMarkerProof,capFalseWall};
assert.equal(anchor.native2F.actualReceivingSupport,48);
assert(anchor.native2F.planClaimsNativeDoesNot>90&&anchor.native2F.actualWalk<anchor.native2F.actualReceivingSupport);
assert.equal(new Set(door.map(d=>d.center.join(','))).size,3);
console.log(JSON.stringify(anchor,null,2));
