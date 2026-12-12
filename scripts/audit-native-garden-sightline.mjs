import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import * as T from 'three';
const BASE='6731309365bb8584d41f6845f627c2b687dcbf8e';
const raw=execFileSync('git',['show',BASE+':worker.js'],{cwd:new URL('../',import.meta.url),maxBuffer:600000});
const sha=createHash('sha256').update(raw).digest('hex');
assert.equal(sha,'9651cadf9ae30105d78949bbbaea1a98267af3d1739681fb81f0241c793ba3ba');
const worker=(await import('data:text/javascript;base64,'+raw.toString('base64'))).default;
const html=await worker.fetch().text();
const from=html.indexOf('const mat='),to=html.indexOf('function view(p,t)');
const native=html.slice(from,to);
const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
const v=new Function('T','document',`const scene=new T.Scene();${native}
 return {scene,mainMass,podium,podiumDetail,trim,portal,gardenBasin,stairCurve,nativeGardenStair,upperStairNative,upperStairBay,citySilhouette,DX,DZ,wing1};`)(T,{createElement:()=>({getContext:()=>ctx})});
v.scene.updateMatrixWorld(true);
const V=(x,y,z)=>new T.Vector3(x,y,z),rad=Math.PI/180,deg=1/rad,compact=p=>p.toArray().map(x=>+x.toFixed(4));
const gather=r=>{const out=[];r.traverseVisible(o=>{if(o.isMesh&&o.material.visible!==false&&o.geometry.attributes.position?.count)out.push(o);});return out;};
const records=gather(v.scene).filter(o=>!v.citySilhouette.includes(o)).map(o=>{
 o.geometry.computeBoundingBox();
 return {o,b:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld),inverse:o.matrixWorld.clone().invert()};
});
const isChild=(o,parent)=>{for(let p=o;p;p=p.parent)if(p===parent)return true;return false;};
const fountainAt=v.gardenBasin.getWorldPosition(V());
const isAtFountain=o=>{
 const q=o.getWorldPosition(V());
 return isChild(o,v.podiumDetail)&&Math.hypot(q.x-fountainAt.x,q.z-fountainAt.z)<.06;
};
const label=o=>o.name||(isAtFountain(o)?'fountain':isChild(o,v.portal)?'upper canopy/arch':isChild(o,v.mainMass)?'original main building solid':isChild(o,v.podium)?'podium deck/shell':isChild(o,v.trim)?'balcony/façade or roof trim':'other '+o.geometry.type);
const rc=new T.Raycaster();
function nearest(a,b,objs=records){
 const d=b.clone().sub(a),bb=new T.Box3().setFromPoints([a,b]).expandByScalar(1e-6);
 rc.set(a,d.clone().normalize());rc.far=d.length();
 return rc.intersectObjects(objs.filter(q=>q.b.intersectsBox(bb)).map(q=>q.o),false)[0];
}
function support(p,rs){
 return nearest(p.clone().add(V(0,.30,0)),p.clone().add(V(0,-.42,0)),rs);
}
const treads=v.nativeGardenStair.filter(o=>o.geometry.parameters?.width===3.5).map(o=>records.find(q=>q.o===o));
const lands=records.filter(q=>v.upperStairNative.includes(q.o)&&/landing|deck|ledge/.test(q.o.name));
const deck=records.filter(q=>isChild(q.o,v.podium)&&q.o.geometry.type==='CylinderGeometry');
const fountainVisible=(eye)=>{
 const features=[V(fountainAt.x,15.51,fountainAt.z),V(fountainAt.x,16.31,fountainAt.z),V(fountainAt.x,17.43,fountainAt.z),V(fountainAt.x,18.91,fountainAt.z)];
 return features.map(target=>{
  const d=target.clone().sub(eye).normalize(),hit=nearest(eye,target.clone().addScaledVector(d,.43));
  return hit?label(hit.object):'no mesh in this sample';
 });
};
const skyOrLower=(eye,bearing,da,pitch,meters)=>{
 const a=bearing+da*rad, y=Math.tan(pitch*rad);
 const hit=nearest(eye,eye.clone().add(V(Math.sin(a)*meters,y*meters,-Math.cos(a)*meters)));
 return hit?{type:label(hit.object),distance:+hit.distance.toFixed(2),point:compact(hit.point)}:null;
};
function record(id,p,feet){
 const eye=V(p.x,feet+1.62,p.z),dir=fountainAt.clone().sub(eye),bearing=Math.atan2(dir.x,-dir.z);
 const compass=+(bearing*deg).toFixed(2), features=fountainVisible(eye);
 const sweep=[-12,-8,-4,0,4,8,12].flatMap(da=>[[-8,0,8].map(p=>({da,p,hit:skyOrLower(eye,bearing,da,p,85)}))]).flat();
 return {id,eye:compact(eye),fountainWindow:features,bearing:compass,
  center:Object.fromEntries([-8,0,8].map(p=>[p,skyOrLower(eye,bearing,0,p,85)])),
  openLower:sweep.filter(q=>q.p===-8&&!q.hit).map(q=>q.da),openSky:sweep.filter(q=>q.p===8&&!q.hit).map(q=>q.da),sweep};
}
const candidates=[];
for(let i=0;i<treads.length;i++){
 const q=treads[i],p=q.o.getWorldPosition(V());p.y=q.b.max.y;
 const under=support(p,[q]);
 assert(under&&Math.abs(under.point.y-q.b.max.y)<1e-5,'missing real tread at '+i);
 const c=record('tread-'+(i+1),p,under.point.y);
 c.eyeHeightRange=[1.55,1.62,1.72].map(y=>{
  const e=under.point.clone().add(V(0,y,0)),d=fountainAt.clone().sub(e),a=Math.atan2(d.x,-d.z);
  return {offset:y,lower:skyOrLower(e,a,0,-8,85),level:skyOrLower(e,a,0,0,85),sky:skyOrLower(e,a,0,8,85)};
 });
 candidates.push(c);
}
for(const q of lands){
 const p=q.b.getCenter(V());p.y=q.b.max.y;
 const under=support(p,[q]);assert(under,'unsupported landing sample '+q.o.name);
 candidates.push(record(q.o.name,p,under.point.y));
}
const rim=[];
for(let a=0;a<360;a+=5)for(const r of [5.5,7.5,10.0,12.0]){
 const p=V(fountainAt.x+Math.sin(a*rad)*r,15.10,fountainAt.z-Math.cos(a*rad)*r);
 const under=support(p,deck);if(!under||Math.abs(under.point.y-15.10)>.15)continue;
 const eye=under.point.clone().add(V(0,1.62,0));
 if(records.some(q=>q.o.geometry.type==='BoxGeometry'&&q.b.containsPoint(eye)&&q.o.geometry.boundingBox.containsPoint(eye.clone().applyMatrix4(q.inverse))))continue;
 rim.push(record('terrace-a'+a+'-r'+r,p,under.point.y));
}
// The reciprocal from a true pad east of the basin, and a deeper alternate
// ray through the fountain into existing north masses. No walking authorization.
const oldCam=V(10,23,-6),oldAim=V(-1.1,17,-.29);
const oldBearing=Math.atan2(oldAim.x-oldCam.x,-(oldAim.z-oldCam.z))*deg;
const nearestFountainBearing=Math.atan2(fountainAt.x-oldCam.x,-(fountainAt.z-oldCam.z))*deg;
const reverse=rim.filter(c=>c.id==='terrace-a85-r5.5'||c.id==='terrace-a95-r5.5').map(c=>{
 const eye=V(...c.eye),target=V(...candidates[22].eye),h=nearest(eye,target);
 return {id:c.id,toward:'tread-23',hit:h?{type:label(h.object),distance:+h.distance.toFixed(2),point:compact(h.point)}:null};
});
const basinBounds=records.find(q=>q.o===v.gardenBasin).b;
const northMesh=lands.find(q=>q.o.name==='upper stair north landing');
const north=candidates.find(q=>q.id===northMesh.o.name);
const northEye=V(...north.eye),nativeFoot=support(V(northEye.x,northEye.y-1.62,northEye.z),[northMesh]).point;
let landingSupport=0,landingClearance=0;const landingObstructions=[];
for(let i=0;i<5;i++)for(let j=0;j<5;j++){
 const p=nativeFoot.clone().add(V((i-2)*.3,0,(j-2)*.3)),under=support(p,[northMesh]);
 assert(under&&Math.abs(under.point.y-nativeFoot.y)<1e-5);
 const hit=nearest(p.clone().add(V(0,.02,0)),p.clone().add(V(0,2.10,0)));
 if(hit)landingObstructions.push({at:compact(p),name:label(hit.object),y:hit.point.y});
 else landingClearance++;
 landingSupport++;
}
const northBear=Math.atan2(fountainAt.x-northEye.x,-(fountainAt.z-northEye.z));
const far=Array.from({length:3},(_,i)=>1.55+.085*i).flatMap(height=>{
 const p=nativeFoot.clone().add(V(0,height,0));
 return [-12,-8,-4,0].flatMap(da=>[-8,8].map(pitch=>({height,da,pitch,hit:skyOrLower(p,northBear,da,pitch,155)})));
});
const nativeRearClosed=[];
const downDetail=[-89.3,-85.3,-81.3].flatMap(b=>[-4,-8,-12,-16,-20].map(pitch=>({b,pitch,hit:skyOrLower(northEye,b*rad,0,pitch,155)})));
for(const dz of [-.60,-.30,0,.30,.60])for(const y of [.08,1.62,2.10]){
 const p=nativeFoot.clone().add(V(0,y,dz)),edge=nearest(p,p.clone().add(V(3,0,0)),records.filter(q=>isChild(q.o,v.mainMass)));
 assert(edge&&label(edge.object)==='original main building solid','rear landing side should stay closed');
 nativeRearClosed.push(compact(edge.point));
}
// Additional −/＋0.70m offsets within the investigated physical tread. Do
// not infer a navigable route merely from finding an optical ray.
const lateralTrials=[];
for(let i=0;i<treads.length;i++){
 const o=treads[i].o,me=treads[i],mn=me.b.getCenter(V());
 const d=V(1,0,0).applyQuaternion(o.quaternion);
 for(const x of [-.7,.7]){
  const p=mn.clone().addScaledVector(d,x);p.y=me.b.max.y;
  const u=support(p,[me]);
  if(!u)continue;
  let pass=false;
  for(const h of [1.55,1.72]){
   const eye=u.point.clone().add(V(0,h,0)),a=Math.atan2(fountainAt.x-eye.x,-(fountainAt.z-eye.z));
   if(!fountainVisible(eye).includes('fountain'))continue;
   if([-12,-8,-4,0,4,8,12].some(da=>!skyOrLower(eye,a,da,-8,85)&&!skyOrLower(eye,a,da,8,85)))pass=true;
  }
  if(pass)lateralTrials.push({index:i+1,x});
 }
}
// Find a supported fountain-side photograph position with genuine visible
// stair geometry. A blocked midpoint is not necessarily a blocked rail edge.
const stairVisual=new Set(v.nativeGardenStair);
const stencil=treads.filter((_,i)=>i%3===0).flatMap(q=>{
 const p=q.b.getCenter(V());
 const d=V(1,0,0).applyQuaternion(q.o.quaternion);
 return [-1.26,0,1.26].map(w=>p.clone().addScaledVector(d,w));
});
const reversePairs=[];
for(let r=4.95;r<=8.01;r+=.30)for(let i=0;i<72;i++){
 const a=i*5*rad,p=V(fountainAt.x+r*Math.sin(a),15.08,fountainAt.z-r*Math.cos(a));
 const foot=support(p,deck);
 if(!foot||Math.abs(foot.point.y-15.0674)>.040)continue;
 if(![-.55,.55].every(x=>[-.55,.55].every(z=>{
   const q=support(foot.point.clone().add(V(x,0,z)),deck);
   return q&&Math.abs(q.point.y-foot.point.y)<.005;
 })))continue;
 const eye=foot.point.clone().add(V(0,1.62,0));
 if(nearest(foot.point.clone().add(V(0,.02,0)),eye.clone().add(V(0,.48,0))))continue;
 if(records.some(q=>q.o.geometry.type==='BoxGeometry'&&q.b.containsPoint(eye)&&q.o.geometry.boundingBox.containsPoint(eye.clone().applyMatrix4(q.inverse))))continue;
 const views=stencil.map(t=>{
  const ext=t.clone().sub(eye).normalize(),h=nearest(eye,t.clone().addScaledVector(ext,.30));
  return h&&stairVisual.has(h.object)?h:null;
 }).filter(Boolean);
 const rail=views.filter(h=>h.object.geometry.parameters?.width!==3.5).length;
 const tread=views.length-rail;
 if(tread>=3&&rail>=2)reversePairs.push({r,azimuth:i*5,eye:compact(eye),tread,rail,anchor:compact(views[Math.floor(views.length/2)].point)});
}
reversePairs.sort((a,b)=>a.r-b.r||(b.tread+b.rail)-(a.tread+a.rail));
const representative=candidates.filter((_,i)=>[0,5,11,17,23,29,35,41,48,49,50,51].includes(i))
 .map(({id,eye,fountainWindow,bearing,center,openLower,openSky})=>({id,eye,fountainWindow,bearing,center,openLower,openSky}));
const canSee=candidates.filter(q=>q.fountainWindow.includes('fountain'));
const simultaneous=candidates.filter(q=>q.fountainWindow.includes('fountain')&&q.openLower.length&&q.openSky.length);
const adjacent=rim.filter(q=>q.fountainWindow.includes('fountain')&&q.openLower.length&&q.openSky.length)
 .map(q=>({id:q.id,eye:q.eye,bearing:q.bearing,openLower:q.openLower,openSky:q.openSky,n:Math.min(...candidates.map(p=>V(...q.eye).distanceTo(V(...p.eye))))}))
 .sort((a,b)=>a.n-b.n).slice(0,5);
console.log(JSON.stringify({BASE,sha,fountainXZ:[fountainAt.x,fountainAt.z],basinAuthoredCenterY:fountainAt.y,basinWorldY:[basinBounds.min.y,basinBounds.max.y],oldOrbit:{eye:compact(oldCam),aim:compact(oldAim),bearing:oldBearing,fountainBearing:nearestFountainBearing},
 distinctTreads:treads.length,visibleFountain:canSee.length,standingCandidates:candidates.length,fountainSkyBasinSameFrame:simultaneous.length,
 representative,simultaneous:simultaneous.map(q=>({id:q.id,eye:q.eye,bearing:q.bearing,openLower:q.openLower,openSky:q.openSky})),closestAdjacent:adjacent,reverseBlockedMidpoints:reverse,reverseSupportedCandidates:reversePairs.slice(0,6),
 northLandingDetail:{supportPoint:compact(nativeFoot),widthSupport:landingSupport,widthClearance:landingClearance,landingObstructions,far,downDetail,oppositeSolidFaceAtX:nativeRearClosed.map(p=>p[0])},lateralTrials,centralLowerBlocked:candidates.filter(q=>q.center[-8]).length,
 centralSkyBlocked:candidates.filter(q=>q.center[8]).length,
 centralLowerBlockTypes:[...new Set(candidates.map(q=>q.center[-8]?.type))],
 centralSkyBlockTypes:[...new Set(candidates.map(q=>q.center[8]?.type))]},null,2));
