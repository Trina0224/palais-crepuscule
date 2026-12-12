import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
import {fit,buildRetailVerticalTrial} from '../src/retail-vertical-fit.mjs';
const pinned='df87687ae5aa1ed0786489fce09c5b56a6a57052',ringSHA='a5563c8cb9322c80b56dca5f035468d9fad5e538';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',cwd:new URL('../',import.meta.url)});
const [source,arrivalCode,ringCode]=[
 git('show',pinned+':worker.js'),
 git('show',pinned+':src/retail-arrival-1f.mjs'),
 git('show',ringSHA+':src/retail-ring-2f.mjs')
];
const moduleFrom=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
const {buildRetailArrival1F,retailArrival1FSpec}=await moduleFrom(arrivalCode);
const importedRing=ringCode.replace("from 'three'","from "+JSON.stringify(import.meta.resolve('three')));
const {buildRetailSpecimen,RETAIL}=await moduleFrom(importedRing);
const html=await (await moduleFrom(source)).default.fetch().text();
const code=html.slice(html.indexOf('const mat=(color,'),html.indexOf('function view(p,t)'));
const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
const document={createElement(){return {getContext:()=>ctx};}};
const scene=new T.Scene();
const {podium,podiumDetail,wing1}=new Function('T','scene','document',code+'\nreturn {podium,podiumDetail,wing1};')(T,scene,document);
scene.updateMatrixWorld(true);
const arrival=buildRetailArrival1F(T,scene,podium,podiumDetail,retailArrival1FSpec,document);
const retail=buildRetailSpecimen(),stair=buildRetailVerticalTrial(T);
scene.add(retail.root,stair.root);scene.updateMatrixWorld(true);
const view=new T.Raycaster();
const meshList=[];
scene.traverseVisible(o=>{
 if(!o.isMesh)return;
 o.geometry.computeBoundingBox();
 meshList.push({o,box:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld),inverse:o.matrixWorld.clone().invert()});
});
const world=([x,z],y)=>new T.Vector3(x+fit.center[0],y,z+fit.center[1]);
const ray=(a,b,list)=>{
 const delta=b.clone().sub(a);
 view.set(a,delta.clone().normalize());view.far=delta.length();
 const bnd=new T.Box3().setFromPoints([a,b]).expandByScalar(1e-6);
 const direct=list.filter(q=>q.box.intersectsBox(bnd)).map(q=>q.o);
 return view.intersectObjects(direct,false);
};
const overhead=(p,y,list)=>ray(world(p,y+.002),world(p,y+fit.headroom),list);
const beneath=(p,y,list)=>ray(world(p,y+.055),world(p,y-.055),list);
const solidAt=(p,y,list)=>{
 const v=world(p,y);
 return list.filter(q=>q.o.geometry.type==='BoxGeometry'&&q.box.containsPoint(v)&&
 q.o.geometry.boundingBox.containsPoint(v.clone().applyMatrix4(q.inverse)));
};
const walk=meshList.filter(q=>stair.walk.has(q.o));
const is=(a,b)=>Math.abs(a-b)<1e-4;
const nm=q=>q.o?.name||q.object?.name||q.o?.geometry.type||q.object?.geometry.type;
const sampleRect=(a,b,c,d,n,m,fn)=>{for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)
 fn(a+(b-a)*i/n,c+(d-c)*j/m);};
test('correct retail identity and negative control: existing public route is physically closed',()=>{
 assert.equal(arrival.root.position.x,fit.center[0]);assert.equal(arrival.root.position.z,fit.center[1]);
 assert.deepEqual(RETAIL.center,fit.center);assert.equal(RETAIL.y,6);
 assert.match(html,/1F 圓樓百貨入口步行/);assert.ok(html.includes(buildRetailArrival1F.toString()));
 assert.ok(arrival.roof.position.y-arrival.roof.geometry.parameters.height/2 < 3.26);
 const list=meshList.filter(q=>q.o.parent===arrival.root);
 assert(ray(world([0,7.25],1.64),world([0,5.8],1.64),list).some(q=>nm(q)==='Retail closed inner boundary'));
 assert(!beneath([0,5.8],0,list).length);
 assert.equal(wing1.rotation.y,-Math.PI/6);
 assert.equal(stair.steps.length,36);assert.ok(is(stair.turn.u1-stair.turn.u0,1.5));
 assert(is(stair.steps.find(q=>q.id==='lower 18').y,3));
 assert(is(stair.steps.find(q=>q.id==='upper 18').y,6));
 for(const st of stair.steps)assert(is(st.u1-st.u0,.27));

});
test('tangential twin flights, landing and bridge are native mesh support trials',()=>{
 const fits=[],hardCollisions=new Set();
 const permanent=meshList.filter(q=>!stair.walk.has(q.o)&&!['atrium guard','atrium guard rail'].includes(q.o.name)&&
   !['Retail in-floor wayfinding','public loop (not support)'].includes(q.o.name));
 for(const st of stair.steps){
  sampleRect(st.u0+.02,st.u1-.02,st.v-.60,st.v+.60,4,12,(u,v)=>{
   const p=stair.at(u,v);assert(beneath(p,st.y,walk).some(q=>q.object===st.mesh&&is(q.point.y,st.y)));
   assert(Math.hypot(...p)<RETAIL.atrium-.02,'tread overlaps 2F ring board');
   for(const hit of [...overhead(p,st.y,permanent),...solidAt(p,st.y+.10,permanent)])hardCollisions.add(nm(hit));
   fits.push(p);
  });
 }
 for(const r of [stair.turn,stair.bridge]){
  sampleRect(r.u0+.02,r.u1-.02,r.v0+.07,r.v1-.07,20,12,(u,v)=>{
   const p=stair.at(u,v);assert(beneath(p,r.y,walk).some(q=>is(q.point.y,r.y)));
   for(const hit of [...overhead(p,r.y,permanent),...solidAt(p,r.y+.10,permanent)])hardCollisions.add(nm(hit));
   fits.push(p);
  });
 }
 const end=stair.bridge;
 sampleRect(end.u0+.02,end.u0+.24,end.v0+.07,end.v1-.07,4,12,(u,v)=>{
  const p=stair.at(u,v);
  assert(Math.hypot(...p)>RETAIL.publicInner&&Math.hypot(...p)<RETAIL.publicOuter);
  assert(beneath(p,6,meshList.filter(q=>q.o===retail.walkSurface)).length);
 });
 console.log({sampledTrials:fits.length,hardCollisions:[...hardCollisions]});
 assert.deepEqual([...hardCollisions],[]);
});
test('only measured 1F closed boundary and 2F continuous inner guard are prospective openings',()=>{
 const floorBlockers=new Set(),upperBlockers=new Set(),guardPanels=new Set(),physicalLower=meshList.filter(q=>!stair.walk.has(q.o));
 const [x,z]=fit.foyer,[u,v]=stair.low;
 const dx=u-x,dz=v-z,L=stair.length;
 for(const off of [-.60,-.30,0,.30,.60]){
  const a=[x+off*dz/L,z-off*dx/L],b=[u+off*dz/L,v-off*dx/L];
  for(let j=0;j<=120;j++){
   const p=[a[0]+(b[0]-a[0])*j/120,a[1]+(b[1]-a[1])*j/120];
   assert(beneath(p,0,walk).length>0);
   for(const q of solidAt(p,.1,physicalLower))floorBlockers.add(nm(q));
  }
  for(const y of [.12,.63,1.64,2.09]){
   for(const q of ray(world(a,y),world(b,y),physicalLower))floorBlockers.add(nm(q));
   const p=stair.at(stair.bridge.u1,fit.upperV+off),q=stair.at(stair.bridge.u0,fit.upperV+off);
   for(const h of ray(world(p,6+y),world(q,6+y),physicalLower)){
    upperBlockers.add(nm(h));guardPanels.add(retail.guards.children.indexOf(h.object));
   }
  }
 }
 console.log({floorBlockers:[...floorBlockers],upperBlockers:[...upperBlockers],lowerTieIn:stair.length,guardPanelSamples:[...guardPanels].sort((a,b)=>a-b)});
 assert.deepEqual([...floorBlockers].sort(),['Retail closed inner boundary','Retail lobby wayfinding']);
 assert.deepEqual([...upperBlockers].sort(),['atrium guard']);
 assert.deepEqual([...guardPanels].sort((a,b)=>a-b),[44,45,46,47]);

});
