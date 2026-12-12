import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {buildHotelGrandSpecimen,grandArrivalSpec as spec} from '../src/hotel-grand-arrival-1f.mjs';
const worker=await readFile(new URL('../worker.js',import.meta.url));
const {default:module}=await import('data:text/javascript;base64,'+worker.toString('base64'));
const js=(await module.fetch().text()).match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const fixture=()=>{
 const fake={createElement:()=>({getContext:()=>new Proxy({}, {get:()=>()=>{}})})};
 const legacyCode=js.slice(js.indexOf('const mat='),js.indexOf('function view('));
 const modelCode=js.slice(js.indexOf('const lobby1FSpec='),js.indexOf('function unionArea6F'));
 return new Function('T','document',`const scene=new T.Scene();${legacyCode}
 ${modelCode}
 const side=buildHotelArrival1F(T,wing1,wing1ArrivalBlock,hotelRearFacade,scene.children,hotelArrival1FSpec,lobby1FSpec,reception1FSpec,buildPalaceLobby1F,addPalaceReception1F,makePalaceReceptionWalk1F);
 return {scene,wing:wing1,wingTrim:wing1Trim,side,podium,portal,retail:()=>buildRetailArrival1F(T,scene,podium,podiumDetail,retailArrival1FSpec,document)};`)(T,fake);
};
const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
const meshList=f=>{const a=[];f.scene.updateMatrixWorld(true);f.scene.traverse(o=>{if(o.isMesh&&visible(o)){o.geometry.computeBoundingBox();a.push([o,o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)]);}});return a;};
const ray=(f,m,a,b)=>{
 const p=f.wing.localToWorld(new T.Vector3(...a)), q=f.wing.localToWorld(new T.Vector3(...b));
 const bb=new T.Box3().setFromPoints([p,q]).expandByScalar(1e-7);
 return new T.Raycaster(p,q.clone().sub(p).normalize(),0,p.distanceTo(q)).intersectObjects(m.filter(([,b])=>b.intersectsBox(bb)).map(([o])=>o),false);
};
test('old end pavilion was sealed; deep unlabelled grand portal exceeds side entrance scale; legacy arches and both wing transforms unchanged',()=>{
 const f=fixture();let m=meshList(f);
 assert(ray(f,m,[-33.75,1.63,20],[-33.75,1.63,17.7]).length>0);
 const g=buildHotelGrandSpecimen(T,f); assert.equal(g.root.parent,null);
 const original=f.wing.matrixWorld.toArray(), podium=f.podium.children[0].uuid, arch=f.portal.children[0].uuid;
 const undo=g.install();m=meshList(f);
 const width=spec.portal[1]-spec.portal[0], side=f.side.profile.opening[1]-f.side.profile.opening[0];
 assert(width>2.5*side);assert(spec.portalHead>2.5*f.side.profile.head);
 for(const x of [-36.95,-35.9,-33.75,-31.1,-30.56])for(const y of [.07,1.64,5,9.8,10.4]){
  const hits=ray(f,m,[x,y,19.01],[x,y,17.99]);assert(!hits.length,JSON.stringify([x,y,hits.map(h=>h.object.name||h.object.geometry.type)]));
 }
 assert(ray(f,m,[-33.75,10.84,19],[-33.75,10.84,17.99]).some(h=>h.object.name==='grand limestone crown'));
 assert.deepEqual(f.wing.matrixWorld.toArray(),original);
 assert.equal(f.podium.children[0].uuid,podium);assert.equal(f.portal.children[0].uuid,arch);
 undo();assert.equal(g.root.parent,null);
 assert(ray(f,meshList(f),[-33.75,1.63,20],[-33.75,1.63,17.7]).length>0);
});
test('same mesh-backed walking session completes full main entrance / shared reception / side door / outdoors loop',()=>{
 const f=fixture(),g=buildHotelGrandSpecimen(T,f);g.install();const retail=f.retail();assert.equal(retail.clearance,390);assert(retail.world.spawn.z>0);const m=meshList(f);
 const points=spec.centerline;
 let p={x:points[0][0],z:points[0][1]}, floorHits=0, clearanceRays=0;
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i], [ox,oz]=points[i-1], n=Math.ceil(Math.hypot(x-ox,z-oz)/.07);
  for(let j=1;j<=n;j++)p=g.step(p,(x-ox)/n,(z-oz)/n);
  assert(Math.hypot(p.x-x,p.z-z)<1e-5,JSON.stringify({i,p,x,z}));
  const l=Math.hypot(x-ox,z-oz),fx=(z-oz)/l,fz=(ox-x)/l;
  for(const wide of [-.595,-.3,0,.3,.595]){
   const ax=ox+wide*fx,az=oz+wide*fz,bx=x+wide*fx,bz=z+wide*fz;
   for(let j=0;j<=n;j+=1){const xx=ax+(bx-ax)*j/n,zz=az+(bz-az)*j/n;
    const hits=ray(f,m,[xx,.04,zz],[xx,-.06,zz]);
    assert(hits.some(h=>Math.abs(h.point.y)<1e-5),`No support at ${i} ${xx}, ${zz}`);floorHits++;
   }
   for(const h of [.07,.46,1.13,1.64,2.09]){
    for(const [a,b] of [[[ax,h,az],[bx,h,bz]],[[bx,h,bz],[ax,h,az]]]){
     const hits=ray(f,m,a,b);assert.equal(hits.length,0,`Blocked at ${i} ${wide}, ${h}: ${hits.map(q=>q.object.name||q.object.geometry.type)}`);clearanceRays++;
    }
   }
  }
 }
 assert(floorHits>6000);assert.equal(clearanceRays,400);console.log({floorHits,clearanceRays});
 assert(!g.allowed(-37.70,0));assert(!g.allowed(-25,-17.2));
});
test('shipping Worker embeds the exact grand geometry and wires three independent controls',()=>{
 const m=(js.match(/const grandArrivalSpec=([^\n]+)/)||[])[1];
 assert.ok(m&&m===JSON.stringify(spec)+';');
 assert.ok(js.includes(buildHotelGrandSpecimen.toString()));
 assert.match(js,/grand\.install\(\);hotelGrandStage=grand;hotelArrivalStage\.root=grand\.root/);
 assert.match(js,/installHotelArrival1F\(\);installRetailArrival1F\(\);/);
 assert.match(js,/enterWalk5F\(world,hotelGrandButton,yaw\+Math\.PI\/2/);
 assert.match(js,/w\.grandArrival===5&&x< -38\.75&&z>21\.55/);
 for(const id of ['walkHotelGrand1F','walkHotelArrival1F','walkRetailArrival1F'])assert.ok(js.includes("getElementById('"+id+"')"));
});

