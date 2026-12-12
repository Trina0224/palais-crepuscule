import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {projectNativeFloorPlan,mountNativeFloorPlan} from '../src/native-floor-plan.mjs';

const src=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(src.slice(src.indexOf('Response(')+9,src.lastIndexOf(',{headers:')));
const native=html.slice(html.indexOf('const mat='),html.indexOf('function view('));
const model=html.slice(html.indexOf('const lobby1FSpec='),html.indexOf('function unionArea6F'));
const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
const doc={createElement(){return{getContext:()=>ctx}}};
const fixture=()=>new Function('T','document',`const scene=new T.Scene();${native}${model}
 const side=buildHotelArrival1F(T,wing1,wing1ArrivalBlock,hotelRearFacade,scene.children,hotelArrival1FSpec,lobby1FSpec,reception1FSpec,buildPalaceLobby1F,addPalaceReception1F,makePalaceReceptionWalk1F);
 const hotel=buildHotelGrandSpecimen(T,{scene,wing:wing1,wingTrim:wing1Trim,side});hotel.install();
 const retail=buildRetailArrival1F(T,scene,podium,podiumDetail,retailArrival1FSpec,document);
 const receiving=buildRetailReceiving2F(T);
 const j=buildWestRetailGallery2F(T,receiving),g=buildWestFragranceAtelier2F(T,receiving);
 const stairs=buildRetailStair1F2F(T,retail,receiving,retailStairSpec);
 stairs.oldWall.visible=false;stairs.oldSign.visible=false;
 scene.add(receiving.root,stairs.root,j.root,g.root);
 scene.updateMatrixWorld(true);
 return {shells:[mainMass,podium],hotel:hotel.root,retail:retail.root,stairs:stairs.root,receiving:receiving.root,jewelry:j.root,fragrance:g.root,grandHidden:hotel.hidden,grandSpec:grandArrivalSpec,sideSpec:hotelArrival1FSpec,retailSpec:retailArrival1FSpec};
 `)(T,doc);

test('real 1F plan projects existing shell, separate actual lobbies and three mapped doors',()=>{
 const f=fixture(),p=projectNativeFloorPlan(T,f,0);
 assert.equal(p.nativeFloor,true);
 assert(p.shell.length>100&&p.components.length>100);
 const list=p.floors.map(x=>x.name);
 for(const name of ['physical slab','grand interior floor','grand arrival plaza','exterior approach slab','Retail entrance landing and lobby slab','Retail 1F supported lobby tie','Retail lower turning platform'])assert(list.includes(name),name);
 assert(!list.some(n=>/annular|bridge/.test(n)));
 assert(p.floors.some(x=>x.group==='hotel')&&p.floors.some(x=>x.group==='retail'));
 for(const label of ['飯店正門','飯店側門','飯店主大廳 · 接待','圓樓精品百貨入口','圓樓精品百貨大廳 · 迎賓','百貨樓梯上 2F'])assert(p.labels.some(x=>x.label===label),label);
 assert(new Set(p.labels.map(x=>x.x+','+x.z)).size===6);
 const centers=new Map(p.labels.map(x=>[x.label,[x.x,x.z]]));
 for(const [label,[x,z]] of [['飯店正門',[-28.228,-15.287]],['飯店側門',[-4.891,-37.608]],['圓樓精品百貨入口',[-7.8,1.018]]])assert(Math.hypot(centers.get(label)[0]-x,centers.get(label)[1]-z)<.012,label);
 assert(p.overview[2]>p.detail[2]&&p.overview[2]>45);
});

test('2F plan only colors the true attached receiving sector/bridge, with two physical storefronts and no fake hotel floors',()=>{
 const f=fixture(),p=projectNativeFloorPlan(T,f,6);
 assert.equal(p.nativeFloor,true);
 assert.deepEqual(p.floors.map(x=>x.name),['2F native annular receiving slab','2F upper bridge precise no-overlap seam']);
 assert(p.floors.every(x=>x.group==='retail'));
 assert(p.labels.some(x=>x.label==='西側珠寶藝廊')&&p.labels.some(x=>x.label==='西側香氛試香室'));
 const old=p.floors[0].path;
 f.receiving.position.x+=1.25;
 const shifted=projectNativeFloorPlan(T,f,6);
 assert.notEqual(shifted.floors[0].path,old);
 assert.equal(shifted.shell,p.shell);
});

test('legacy planning magnification is not used; missing basement and isolated high floor are not sold as built floor plans',()=>{
 const f=fixture(),base=projectNativeFloorPlan(T,f,0),high=projectNativeFloorPlan(T,f,20),below=projectNativeFloorPlan(T,f,-6);
 assert.equal(high.nativeFloor,false);assert.equal(high.nativeSection,true);assert.deepEqual(high.labels,[]);
 assert.equal(below.nativeFloor,false);assert.equal(below.nativeSection,false);assert.equal(below.shell,'');
 // Turning off the non-native structure UI hides a group, not its world geometry.
 f.shells[0].visible=false;f.shells[1].visible=false;f.retail.visible=false;
 const after=projectNativeFloorPlan(T,f,0);
 assert.deepEqual(base,after);
 assert(html.includes(projectNativeFloorPlan.toString()));
 assert(html.includes(mountNativeFloorPlan.toString()));
 assert.match(html,/id="plan"[^>]+>平面圖 · 依實景/);
 assert.match(html,/structureButton\.textContent=.*結構規劃草圖（舊比例）/);
});

test('all native 1F doorway section probes stay open and honor drawRange of the retained retail roof cap',()=>{
 const f=fixture(),p=projectNativeFloorPlan(T,f,0);
 const segs=[...(p.shell+p.components).matchAll(/M(-?[\d.]+),(-?[\d.]+)L(-?[\d.]+),(-?[\d.]+)/g)].map(m=>m.slice(1).map(Number));
 const cross=(a,b,c,d)=>(b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]);
 const crossing=(a,b)=>{
  let n=0;
  for(const [x,z,X,Z] of segs){
   const c=[x,z],d=[X,Z],den=cross(a,b,c,d);
   if(Math.abs(den)<1e-7)continue;
   const t=cross(a,c,c,d)/den,u=cross(a,c,a,b)/den;
   if(t>.015&&t<.985&&u>-.01&&u<1.01)n++;
  }
  return n;
 };
 const h=(x,z)=>{const q=f.hotel.localToWorld(new T.Vector3(x,0,z));return[q.x,q.z];};
 const R=(x,z)=>[x-7.8,z-14.181793068761735];
 for(const x of [-34.15,-33.75,-33.20])assert.equal(crossing(h(x,18.95),h(x,17.8)),0,'hotel main '+x);
 for(const x of [-25.35,-24.9,-24.2])assert.equal(crossing(h(x,-13.49),h(x,-12.30)),0,'hotel side '+x);
 for(const x of [-.60,0,.60])assert.equal(crossing(R(x,16.22),R(x,14.74)),0,'retail '+x);
 assert(crossing(R(3.5,16.22),R(3.5,14.55))>0,'retail intact neighboring shell');
 assert(crossing(h(-21.5,-13.49),h(-21.5,-12.3))>0,'hotel intact neighboring wall');
});
