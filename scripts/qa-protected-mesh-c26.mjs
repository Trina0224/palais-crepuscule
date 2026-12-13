// Read-only dual-tree audit of the pinned release. No view toggle or deployment side effects.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
const BASE='55abddc4a5039a3401629b56970f9a30d3db35ed';
const pin=Buffer.from(execFileSync('git',['show',BASE+':worker.js'],{cwd:new URL('../',import.meta.url),maxBuffer:600000}));
const {readFile}=await import('node:fs/promises');
const bytes=process.env.PALAIS_WORKER_FILE?await readFile(process.env.PALAIS_WORKER_FILE):pin;
const sha=createHash('sha256').update(bytes).digest('hex');
const {default:worker}=await import('data:text/javascript;base64,'+bytes.toString('base64'));
const h=await worker.fetch(new Request('https://palais-audit.test')).text();
const range=(start,end)=>{const a=h.indexOf(start),b=h.indexOf(end,a+start.length);assert(a>=0&&b>a);return h.slice(a,b);};
const fake=new Proxy({}, {get:()=>()=>{},set:()=>true});
const document={createElement:()=>({getContext:()=>fake})};
const v=new Function('T','document',`const scene=new T.Scene();${range('const mat=','function view(p,t)')}
${range('/* v0.14 schematic','const overlay=')}
 return {scene,mainMass,wing1,wing1Trim,wing1ArrivalBlock,hotelRearFacade,podium,podiumDetail,CX,CZ,floors,S,bPoly,lobbyVoid,atrium,meshSectionXZ,trim,portal,nativeGardenStair,upperStairNative,gardenBasin,citySilhouette,buildMountainBasinSetting,
 buildHotelArrival1F,buildHotelGrandSpecimen,hotelArrival1FSpec,grandArrivalSpec,lobby1FSpec,reception1FSpec,
 buildPalaceLobby1F,addPalaceReception1F,makePalaceReceptionWalk1F,buildRetailArrival1F,retailArrival1FSpec,buildRetailReceiving2F,
 buildWestRetailGallery2F,prepareWestRetailWalk2F,buildWestFragranceAtelier2F,prepareWestFragranceWalk2F,buildRetailStair1F2F,retailStairSpec};`)(T,document);
const {scene,wing1,podium}=v;
scene.updateMatrixWorld(true);
const envelopeMeshes=[];for(const parent of [v.mainMass,podium])parent.traverse(o=>{if(o.isMesh)envelopeMeshes.push(o);});
const side=v.buildHotelArrival1F(T,wing1,v.wing1ArrivalBlock,v.hotelRearFacade,scene.children,v.hotelArrival1FSpec,v.lobby1FSpec,v.reception1FSpec,v.buildPalaceLobby1F,v.addPalaceReception1F,v.makePalaceReceptionWalk1F);
const grand=v.buildHotelGrandSpecimen(T,{scene,wing:wing1,wingTrim:v.wing1Trim,side});grand.install();
const retail=v.buildRetailArrival1F(T,scene,podium,v.podiumDetail,v.retailArrival1FSpec,document);
const sector=v.buildRetailReceiving2F(T),jewelry=v.buildWestRetailGallery2F(T,sector),west=v.prepareWestRetailWalk2F(T,jewelry,document);
const scent=v.buildWestFragranceAtelier2F(T,sector),east=v.prepareWestFragranceWalk2F(T,scent,document);
const stair=v.buildRetailStair1F2F(T,retail,sector,v.retailStairSpec,{domain:(x,z)=>west.domain(x,z)||east.domain(x,z)});
stair.oldWall.visible=false;stair.oldSign.visible=false;
scene.add(sector.root,jewelry.root,scent.root,stair.root);
const grade=scene.children.find(o=>o.geometry?.parameters.width===240&&o.geometry.parameters.height===.2);
if(grade&&v.buildMountainBasinSetting)v.buildMountainBasinSetting(T,grade,v.citySilhouette).install(scene);
scene.updateMatrixWorld(true);
function list(root){const out=[];root.traverseVisible(o=>{if(o.isMesh&&o.geometry.attributes.position?.count)out.push(o);});return out;}
function stable(o){
 const g=o.geometry,x=createHash('sha256'),p=g.attributes.position,i=g.index;
 x.update(JSON.stringify({name:o.name,positions:p.count,world:o.matrixWorld.elements,draw:g.drawRange,groups:g.groups}));
 x.update(Buffer.from(p.array.buffer,p.array.byteOffset,p.array.byteLength));
 if(i)x.update(Buffer.from(i.array.buffer,i.array.byteOffset,i.array.byteLength));
 return x.digest('hex');
}
const groups={palaceShellAndArrival:list(v.mainMass),roundShell:list(podium),podiumTerraceAndFountain:list(v.podiumDetail),
 oldStair:v.nativeGardenStair,upperLanding:v.upperStairNative,retailArrival:list(retail.root),retailStair:list(stair.root),retail2F:list(sector.root),
 decorativeTrim:list(v.trim),nativeSkyArch:list(v.portal)};
const signatures=Object.fromEntries(Object.entries(groups).map(([key,items])=>{
 const digest=createHash('sha256').update(items.map(stable).sort().join('\n')).digest('hex');
 return [key,{count:items.length,digest}];
}));
const coords=(x,z)=>wing1.localToWorld(new T.Vector3(x,0,z));
const V=(x,y,z)=>new T.Vector3(x,y,z);
const opens=v.hotelArrival1FSpec.opening,front=v.grandArrivalSpec.portal;
const markers=[
 ['grand',coords((front[0]+front[1])/2,18),coords(0,-1).sub(coords(0,0)).normalize()],
 ['side',coords((opens[0]+opens[1])/2,opens[2]),coords(0,1).sub(coords(0,0)).normalize()],
 ['retail',V(retail.root.position.x,0,retail.root.position.z+15.20),V(0,0,-1)]
];
const clip=process.env.PALAIS_QA_FORCE_PLUG;
if(clip){
 const slot=markers.find(d=>d[0]===clip);assert(slot);
 const plug=new T.Mesh(new T.BoxGeometry(1.6,2.4,1.6),new T.MeshBasicMaterial());
 plug.position.copy(slot[1]);plug.position.y=1.2;scene.add(plug);scene.updateMatrixWorld(true);
}
const all=list(scene).filter(o=>!o.name.includes('inlay')&&!o.name.includes('orientation')).map(o=>{
 o.geometry.computeBoundingBox();return [o,o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)];
});
const rc=new T.Raycaster();
function shoot(a,b){
 const d=b.clone().sub(a),bb=new T.Box3().setFromPoints([a,b]).expandByScalar(.00001);
 rc.set(a,d.clone().normalize());rc.far=d.length();
 return rc.intersectObjects(all.filter(([o,g])=>bb.intersectsBox(g)).map(([o])=>o),false);
}
const swept=markers.map(([id,p,v])=>{
 const q=(w,d,h)=>p.clone().addScaledVector(V(v.z,0,-v.x),w).addScaledVector(v,d).add(V(0,h,0));
 let clear=0,support=0;
 for(const w of [-.60,-.30,0,.30,.60]){
  for(const h of [.10,.60,1.65,2.10]){
   const a=q(w,-.24,h),b=q(w,.24,h);
   assert(!shoot(a,b).length&&!shoot(b,a).length,id+' physical threshold clash');clear+=2;
  }
  for(const d of [-.21,0,.21]){
   assert(shoot(q(w,d,.045),q(w,d,-.029)).some(q=>Math.abs(q.point.y)<.002),id+' missing threshold support');support++;
  }
 }
 return {id,center:p.toArray(),clear,support};
});
let samples=0;
for(const [x,z] of v.grandArrivalSpec.centerline){
 const p=coords(x,z);
 assert(shoot(p.clone().add(V(0,.072,0)),p.clone().add(V(0,-.055,0))).some(q=>Math.abs(q.point.y)<.002),'grand route support cross-check');samples++;
}
const y6=[sector.landing.u0,.5*(sector.landing.u0+sector.landing.u1),sector.landing.u1];
let landing=0;
for(const u of y6)for(const w of [sector.landing.v0,4.12,sector.landing.v1]){
 const [x,z]=sector.bounds.pos(u,w),c=sector.bounds.center;
 if(shoot(V(c[0]+x,6.06,c[1]+z),V(c[0]+x,5.95,c[1]+z)).some(q=>Math.abs(q.point.y-6)<.001))landing++;
}
assert(landing===9);
const sightEye=V(8.85,21.6301,-7.33);
const footing=shoot(V(8.85,20.09,-7.33),V(8.85,19.95,-7.33)).find(q=>q.object.name==='upper stair north landing');
assert(footing&&Math.abs(sightEye.y-footing.point.y-1.62)<.002);
const rotatedWing=coords(-1,0).sub(coords(0,0)).normalize(),otherWing=V(0,0,1);
const wrapAngle=Math.acos(rotatedWing.dot(otherWing))*180/Math.PI;
const shellCircle={center:[retail.root.position.x,retail.root.position.z],radius:retail.original.geometry.parameters.radiusTop};
assert(Math.abs(wrapAngle-120)<1e-7);
assert.deepEqual(shellCircle,{center:[-7.8,-14.181793068761735],radius:15.2});
const report={BASE,sha,wrapAngle,shellCircle,signatures,swept,grandRouteAnchorSupports:samples,upperRetailLandingSupports:landing,terraceEye:[...sightEye.toArray()],terraceFootY:footing.point.y,materialNotHashed:true};
if(process.env.PALAIS_BASE_REPORT){
 const base=JSON.parse(await readFile(process.env.PALAIS_BASE_REPORT,'utf8'));
 for(const name of Object.keys(signatures))assert.deepEqual(signatures[name],base.signatures[name],'protected geometry drift '+name);
 assert.deepEqual(report.swept,base.swept);assert.equal(report.wrapAngle,base.wrapAngle);assert.deepEqual(report.shellCircle,base.shellCircle);assert.equal(report.terraceFootY,base.terraceFootY);
}
console.log(JSON.stringify(report,null,2));
