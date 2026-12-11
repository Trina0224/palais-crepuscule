import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from 'three';
const source=await readFile(new URL('../worker.js',import.meta.url));
const {default:worker}=await import('data:text/javascript;base64,'+source.toString('base64'));
const js=(await worker.fetch().text()).match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const region=(a,b)=>{const i=js.indexOf(a),j=js.indexOf(b,i);assert(i>=0&&j>i,[a,b]);return js.slice(i,j);};
const noop=()=>{},canvas={getContext:()=>({fillRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,stroke:noop})};
const M=new Function('T','document',`
 ${region('const scene=new','const cam=new')}
 ${region('const mat=', 'function view(')}
 const native=scene.children.filter(o=>!o.isLight),terrain=native.find(o=>o.isMesh&&o.geometry.parameters?.width===240&&o.position.y===-.2);
 const nativeGroups=[mainMass,podium,trim,podiumDetail],masses=[];
 for(const part of [mainMass,podium])part.traverse(o=>{if(o.isMesh)masses.push(o);});
 ${region('/* v0.14 schematic','function labelSprite')}
 const labelSprite=()=>{};
 ${region('function zone(','const overlay=')}
 scene.updateMatrixWorld(true);
 return {native,nativeGroups,terrain,masses,floors,S,wing1,elevatorPlan:liftLink};
`)(T,{createElement:()=>canvas});
const f=M.floors.find(r=>r.id==='1F');

const EPS=1e-5,r=.60,avatar=.52;
const nativeScaleFix=(p)=>p.map(v=>v/M.S);
const dist=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const length=line=>line.slice(1).reduce((k,b,i)=>k+dist(line[i],b),0);
const fld=M.floors.find(x=>x.id==='1F');
assert.equal(fld,f);
assert.equal(f.y,0);
const spec=f.circulation, palace=spec.lobbyApproaches.find(x=>x.destination==='palace-lobby');
const podium=spec.lobbyApproaches.find(x=>x.destination==='retail-lobby');
assert.equal(palace.zoneId,'1F-A');assert.equal(podium.zoneId,'1F-B');
assert.deepEqual(palace.points[0],spec.linkToWingC[3]);
// Follow Building 1 interior arrival to the original drawing's link-lift
// waiting endpoint. The target is NOT an authored native door or arrival.
const planning=[...palace.points.slice().reverse(),...spec.linkToWingC.slice(0,3).reverse()];
const projection=planning.map(nativeScaleFix),shed=M.wing1.children.find(o=>o.isMesh&&o.geometry.parameters?.width===38&&o.geometry.parameters?.height===12&&o.geometry.parameters?.depth===13);
assert(shed);
const qWorld=new T.Vector3();
const local=(p,Y=0)=>M.wing1.worldToLocal(qWorld.set(p[0],Y,p[1])).clone().toArray();
const nativeLocals=projection.map(p=>local(p));
const block=new T.Box3().setFromObject(shed,true);shed.geometry.computeBoundingBox();
const boundary=shed.geometry.boundingBox.clone().translate(shed.position);
const clearance=Math.min(...nativeLocals.map(([x,,z])=>Math.min(x-boundary.min.x,boundary.max.x-x,z-boundary.min.z,boundary.max.z-z)-r));
assert(clearance>.94);
assert.deepEqual([block.min.y,block.max.y],[0,15]);
assert(2.10<block.max.y);
const inv=new T.Matrix4().copy(shed.matrixWorld).invert();
const occupancy=(p,Y)=>shed.geometry.boundingBox.containsPoint(new T.Vector3(p[0],Y,p[1]).applyMatrix4(inv));
const sample=(poly,rad)=>{
 const out=[];
 for(let j=1;j<poly.length;j++){
  const a=poly[j-1],b=poly[j],n=Math.ceil(dist(a,b)/.10);
  for(let i=j===1?0:1;i<=n;i++){
   const t=i/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
   out.push([x,z]);for(let k=0;k<12;k++){const ang=Math.PI*k/6;out.push([x+rad*Math.cos(ang),z+rad*Math.sin(ang)]);}
  }
 }
 return out;
};
const building=[];
for(const o of M.native)if(o!==M.terrain)o.traverse(o=>{if(o.isMesh){
 const b=new T.Box3().setFromObject(o,true);
 // For top-side support at the floor datum, exclude geometry entirely
 // above the downward ray and below its verification tolerance.
 if(b.min.y<=.22&&b.max.y>=-EPS)building.push(o);
}});
const slab=f.group.children.filter(o=>o.isMesh&&o.userData.surface==='slab');
assert(slab.length);assert(M.terrain);
const nearStartRay=new T.Raycaster();
function supports(objects,[x,z],Y=0){
 nearStartRay.ray.origin.set(x,Y+.22,z);nearStartRay.ray.direction.set(0,-1,0);nearStartRay.far=.34;
 return nearStartRay.intersectObjects(objects,false).some(hit=>Math.abs(hit.point.y-Y)<EPS);
}
const planSamples=sample(planning,r),nativeSamples=sample(projection,r);
assert(planSamples.every(p=>supports(slab,p)), 'Positive: schematic has real planning slab triangles, not native support');
assert(!nativeSamples.some(p=>supports(building,p)), 'Baseline changed: new native Y=0 support; re-audit');
assert(nativeSamples.every(p=>[.05,1.08,2.10].every(y=>occupancy(p,y))),
  'Baseline changed: some projected point is no longer inside the native solid');
assert(nativeSamples.every(p=>supports([M.terrain],p,-.1)));
assert(!nativeSamples.some(p=>supports([M.terrain],p,0)));
const control=new T.Mesh(new T.BoxGeometry(2,.25,2),new T.MeshBasicMaterial());
control.position.set(projection[0][0],-.125,projection[0][1]);control.updateMatrixWorld(true);
assert(supports([control],projection[0]),'Positive: actual native-style slab placed at exact floor is detected');
assert(!supports([control],[projection[0][0]+1.30,projection[0][1]]),'Negative: outside the actual positive-control tile');
assert(!occupancy([25,45],1.08),'Negative: detector does not classify a far exterior point as solid');
const edge=M.elevatorPlan.slice(0,2).map(v=>[v.x/M.S,v.z/M.S]);
const pointSeg=(p,a,b)=>{
 const t=Math.min(1,Math.max(0,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/dist(a,b)**2));
 return dist(p,[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
};
const setback=pointSeg(projection.at(-1),...edge);
assert(Math.abs(setback-.65/3)<EPS);
const core=JSON.parse(js.match(/^const elevatorCore=(.+);$/m)[1]);
assert.deepEqual(core.floors.map(q=>q.id),['4F','5F','6F']);
assert(spec.checkedWidth/M.S<avatar);
console.log(JSON.stringify({
 result:'NO-GO: no native 1F walk was added',
 worker:{bytes:source.length,sha256:createHash('sha256').update(source).digest('hex')},
 datum:f.y,planScale:M.S,sourceChecks:{plannedZones:[palace.zoneId,podium.zoneId],nativeCoreLevels:core.floors.map(q=>q.id)},
 route:{schematicLength:length(planning),nativeProjectionLength:length(projection),straightLineLowerBound:dist(projection[0],projection.at(-1)),schematicWidth:spec.checkedWidth,projectedWidth:spec.checkedWidth/M.S,nativeAvatarSquareWidth:avatar,
       arrivalXZ:projection[0],waitingXZ:projection.at(-1),arrivalWingLocalXZ:[nativeLocals[0][0],nativeLocals[0][2]],waitingWingLocalXZ:[nativeLocals.at(-1)[0],nativeLocals.at(-1)[2]]},
 samples:{schematicSlab:[planSamples.length,planSamples.length],nativeY0Support:[0,nativeSamples.length],nativeBodyInsideLegacySolid:[nativeSamples.length,nativeSamples.length],terrainMinusPointOne:[nativeSamples.length,nativeSamples.length]},
 proof:{continuousBandWidth:2*r,minBandDistanceInsideSolid:clearance,nativeClosedSolidY:[block.min.y,block.max.y],measuredProjectedWaitToShaftRim:setback}
},null,2));
