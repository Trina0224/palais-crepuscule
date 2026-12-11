import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from 'three';

const sha='7f6f7542c03561c9f7ded428069bece88cb903a38225f91d27caf3b8d88cbf23';
const source=await readFile(process.argv[2]??new URL('../worker.js',import.meta.url));
const actual=createHash('sha256').update(source).digest('hex');
assert.equal(actual,sha,'Use the exact v0.15.17 Worker, not whatever base later branches happen to contain.');
const html=JSON.parse(source.toString('utf8').match(/new Response\(("(?:[^"\\]|\\[\s\S])*")/)[1]);
const opened=html.indexOf('const mat=(color,');
const closed=html.indexOf('function view(p,t)',opened);
assert(opened>0&&closed>opened);
const geometrySource=html.slice(opened,closed);
assert(geometrySource.includes('vtx.y=remapY(vtx.y)'));
assert(geometrySource.includes('box(240,.2,240,mat(0x56505e),0,-.2,0);'));
const context=new Proxy({}, {get:()=>()=>{},set:()=>true});
const document={createElement(tag){assert.equal(tag,'canvas');return {getContext:()=>context};}};
const scene=new T.Scene();
const native=new Function('T','scene','document',geometrySource+'\nreturn {CX,CZ,mainMass,podium,trim,podiumDetail};')(T,scene,document);
const {CX,CZ,mainMass,podium,trim,podiumDetail}=native;
scene.updateMatrixWorld(true);
const known=podium.children.filter(o=>o.geometry?.parameters.radiusTop===15.2&&o.geometry.parameters.height===12);
assert.equal(known.length,1);
const solid=known[0];
const base=scene.children.filter(o=>o.geometry?.parameters.width===240&&o.geometry.parameters.height===.2);
assert.equal(base.length,1);
const grade=base[0];
const bounds=new Map(),group=new Map(),flat=[];
const material=new T.MeshBasicMaterial({side:T.DoubleSide}); // Actual triangles; detect inward as well as outward faces.
for(const item of scene.children){
 const family=item===mainMass?'wing':item===trim?'wingTrim':item===podium?'podium':item===podiumDetail?'podiumDetail':item===grade?'ground':'detached';
 item.traverse(o=>{
  if(!o.isMesh)return;
  const aabb=o.geometry.boundingBox??(o.geometry.computeBoundingBox(),o.geometry.boundingBox);
  const world=aabb.clone().applyMatrix4(o.matrixWorld);
  bounds.set(o,world);group.set(o,family);o.material=material;
  flat.push(o);
 });
}
function meshTag(o){
 if(o===solid)return 'solidPodium';
 const geo=o.geometry,g=group.get(o);
 if(g==='podiumDetail'&&geo.type==='TorusGeometry')return 'podiumDetail:torus';
 return g+':'+(o.name||geo.type);
}
const rnd=x=>Number(x.toFixed(5));
const boxJSON=o=>[bounds.get(o).min.toArray().map(rnd),bounds.get(o).max.toArray().map(rnd)];
function hits(from,dir,far,omit,dedupe=true){
 const end=from.clone().addScaledVector(dir,far),box=new T.Box3().setFromPoints([from,end]).expandByScalar(.00006);
 const hits=new T.Raycaster(from,dir,0,far).intersectObjects(flat.filter(o=>!(omit&&omit.has(o))&&box.intersectsBox(bounds.get(o))),false);
 if(!dedupe)return hits;
 const unique=new Set();
 return hits.filter(h=>!unique.has(h.object)&&(unique.add(h.object),true));
}
const lateral=Array.from({length:13},(_,i)=>(i-6)*.15);
const heights=[.025,.15,.25,.375,.48,.60,.75,.9,1.05,1.20,1.35,1.50,1.65,1.8,1.95,2.10];
const omitSolid=new Set([solid]);
const rStart=20.5,rEnd=5.4;
const candidate=(deg,all=true)=>{
 const a=deg*Math.PI/180,ux=Math.cos(a),uz=Math.sin(a),v=new T.Vector3(-ux,0,-uz);
 const row={azimuth:deg,casts:lateral.length*heights.length,first:{},outside:{},rotatedNearDoor:{},any:{},nonPodium:{},free:0,blocked:0,rawBlocked:0};
 const count=(dest,mesh,r)=>{const key=meshTag(mesh),d=dest[key]??={count:0,min:Infinity,max:-Infinity};d.count++;d.min=Math.min(d.min,rnd(r));d.max=Math.max(d.max,rnd(r));};
 for(const w of lateral)for(const y of heights){
  const from=new T.Vector3(CX+ux*rStart-uz*w,y,CZ+uz*rStart+ux*w);
  const raw=hits(from,v,rStart-rEnd,new Set()); if(raw.length)row.rawBlocked++;
  const mods=raw.filter(h=>h.object!==solid);
  if(!mods.length){row.free++;continue;}
  row.blocked++;
  for(const [i,h] of mods.entries()){
   const r=rStart-h.distance;
   if(i===0)count(row.first,h.object,r);
   count(row.any,h.object,r);
   if(Math.hypot(r,w)>15.20005)count(row.outside,h.object,r);
   if(r>14.85&&r<15.65)count(row.rotatedNearDoor,h.object,r);
   if(!['podium','podiumDetail'].includes(group.get(h.object)))count(row.nonPodium,h.object,r);
  }
 }
 if(!all)return {azimuth:deg,blocked:row.blocked,rawBlocked:row.rawBlocked,nonPodium:Object.keys(row.nonPodium),outside:Object.keys(row.outside)};
 return row;
};
const plusZ=candidate(90);
const survey=[];
for(let a=0;a<360;a+=10)survey.push(candidate(a,false));
// In the exact +Z direction, inspect support under the arrival rectangle,
// no hypothesis-specific native podium replacement is inserted.
const support={radii:[15.25,20.50],total:0,noNativeSupportAtY0:0,firstBelow:{}};
const down=new T.Vector3(0,-1,0);
for(const x of lateral)for(let i=0;i<=105;i++){
 const r=15.25+i*.05;
 const found=hits(new T.Vector3(CX+x,.055,CZ+r),down,.60,omitSolid);
 const first=found[0];
 support.total++;
 if(!first||Math.abs(first.point.y)>.0125)support.noNativeSupportAtY0++;
 const label=first?meshTag(first.object)+' @ '+rnd(first.point.y):'no surface within range';
 support.firstBelow[label]=(support.firstBelow[label]??0)+1;
}
// Mock shell uses the pinned cylinder polygon vertex clock and same exact R=15.2 contour.
// It is a separate geometry probe, never a modification to the Worker or old wings.
const shellSeg=112, rimOuter=15.2, rimInner=14.92, header=3.20;
const shell=new T.Group();
const vertex=(rad,a)=>[rad*Math.sin(a),rad*Math.cos(a)];
const makeSliver=(a,b,y0,y1)=>{
 const s=new T.Shape();
 [vertex(rimOuter,a),vertex(rimOuter,b),vertex(rimInner,b),vertex(rimInner,a)].forEach(([x,z],i)=>i?s.lineTo(x,z):s.moveTo(x,z));s.closePath();
 const geom=new T.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false});
 const piece=new T.Mesh(geom,material);piece.rotation.x=Math.PI/2;piece.position.set(CX,y1,CZ);shell.add(piece);
};
let sectors=0;
for(let i=0;i<shellSeg;i++){
 const a=2*Math.PI*i/shellSeg,b=2*Math.PI*(i+1)/shellSeg;
 const front=Math.min((a+b)/2,2*Math.PI-(a+b)/2)<Math.PI/16;
 if(front)sectors++;
 makeSliver(a,b,front?header:0,15);
}
shell.updateMatrixWorld(true);
const from=new T.Vector3(),vZ=new T.Vector3(0,0,-1);
const aperture={prototypeOnly:true,outerRadius:rimOuter,innerRadius:rimInner,head:header,openingSectors:sectors,
 scopedDecorationMask:{localsAbsoluteXMax:3.20,zMin:14.80,zMax:16.00,yMax:3.20},casts:0,otherMeshBlockers:0,replacementShellBlockers:0,flankControls:0,headControls:0};
const inDecorationMask=h=>group.get(h.object)==='podiumDetail'&&Math.abs(h.point.x-CX)<=3.20&&h.point.z-CZ>=14.80&&h.point.z-CZ<=16&&h.point.y<=3.20;
for(const x of lateral)for(const y of heights){
 from.set(CX+x,y,CZ+rStart);aperture.casts++;
 if(hits(from,vZ,rStart-rEnd,omitSolid,false).some(h=>!inDecorationMask(h)))aperture.otherMeshBlockers++;
 if(new T.Raycaster(from,vZ,0,rStart-rEnd).intersectObjects(shell.children).length)aperture.replacementShellBlockers++;
}
for(const x of [-3.8,3.8])for(const y of [.025,1.05,2.10]){
 from.set(CX+x,y,CZ+rStart);
 if(new T.Raycaster(from,vZ,0,rStart-rEnd).intersectObjects(shell.children).length)aperture.flankControls++;
}
for(const x of [-.9,0,.9]){
 from.set(CX+x,3.30,CZ+rStart);
 if(new T.Raycaster(from,vZ,0,rStart-rEnd).intersectObjects(shell.children).length)aperture.headControls++;
}
const result={aperture,workerSHA256:actual,geometryVerticesAreRemapped:true,solidWorldBounds:boxJSON(solid),groundWorldBounds:boxJSON(grade),
 exactMeshCount:flat.length,lateral:1.80,verticalHeights:heights,rayInterval:[rStart,rEnd],plusZ,support,survey};
// Report the actual deterministic output before baseline regression assertions.
console.log(JSON.stringify(result,null,2));
assert.equal(bounds.get(solid).max.y,15);
assert.equal(plusZ.rawBlocked,plusZ.casts);
assert(plusZ.blocked>0&&plusZ.outside['podiumDetail:torus']?.count>0);
assert(survey.every(a=>a.blocked>0));
assert.equal(aperture.otherMeshBlockers,0);
assert.equal(aperture.replacementShellBlockers,0);
assert.equal(aperture.flankControls,6);
assert.equal(aperture.headControls,3);
