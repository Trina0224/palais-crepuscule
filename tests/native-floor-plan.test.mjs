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
 assert.deepEqual(p.floors.map(x=>x.name),['2F native annular receiving slab','2F upper bridge precise no-overlap seam','Retail upper stair tread 18']);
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

test('2F reflects actual installed jambs, low counters and the two closed sector ends',()=>{
 const f=fixture(),p=projectNativeFloorPlan(T,f,6);
 assert.deepEqual(p.doors.map(d=>[d.label,d.width]),[['西側珠寶藝廊',1.72],['西側香氛試香室',1.8]]);
 assert.deepEqual(p.fixtures.map(o=>o.name),['Jewelry case base -1','Jewelry case base 1','Fragrance display timber console','Fitting bench timber base']);
 for(const q of p.fixtures)assert(q.path.length>25,q.name);
 const sample=f.jewelry.getObjectByName('Gallery left front jamb');
 sample.scale.z=.5;
 const moved=projectNativeFloorPlan(T,f,6);
 assert(moved.doors[0].width>p.doors[0].width);
 assert.deepEqual(moved.doors[1],p.doors[1]);
 assert.equal(moved.doors.length,2);
 assert.equal(p.guards.filter(g=>g.name.startsWith('Closed end')).length,2);
 assert.equal(p.guards.filter(g=>g.name.startsWith('Continuous stair bridge')).length,2);
 assert.equal(p.guards.filter(g=>g.name.startsWith('Guard return closes')).length,2);
 f.fragrance.getObjectByName('Fitting bench timber base').visible=false;
 assert.equal(projectNativeFloorPlan(T,f,6).fixtures.length,3);
});

test('1F plan distinguishes bounded outdoor approaches from hotel and retail interiors',()=>{
 const p=projectNativeFloorPlan(T,fixture(),0);
 assert.deepEqual(p.floors.filter(f=>f.outdoor).map(f=>f.name).sort(),[
  'Retail front court slope from native grade','exterior approach slab','grand arrival plaza',
  'grand exterior north path','grand exterior west path','grand rear return path'
 ].sort());
 for(const name of ['Retail entrance landing and lobby slab','physical slab','grand interior floor']){
  assert(p.floors.some(f=>f.name===name&&!f.outdoor),name);
 }
});

test('exact 2F rendering areas are restricted to the installed sector and stair bridge',()=>{
 const f=fixture(),p=projectNativeFloorPlan(T,f,6);
 const area=path=>[...path.matchAll(/M([^LZ]+)L([^LZ]+)L([^LZ]+)Z/g)].reduce((a,m)=>{
  const [[x,z],[u,v],[X,Z]]=m.slice(1).map(s=>s.split(',').map(Number));
  return a+Math.abs((u-x)*(Z-z)-(X-x)*(v-z))/2;
 },0);
 const polygonAreas=p.floors.map(o=>area(o.path));
 const expected=p.floors.map(q=>{
  const o=(q.landing?f.stairs:f.receiving).getObjectByName(q.name);
  const ray=new T.Vector3();
  const ge=o.geometry, vs=ge.attributes.position;
  const at=i=>ray.fromBufferAttribute(vs,ge.index?ge.index.getX(i):i).applyMatrix4(o.matrixWorld).toArray();
  let n=0;
  for(let i=0;i<(ge.index?.count??vs.count);i+=3){
   const [[a,h,b],[c,j,d],[e,k,g]]=[at(i),at(i+1),at(i+2)];
   if([h,j,k].every(y=>Math.abs(y-6)<.0001))n+=Math.max(0,(d-b)*(e-a)-(c-a)*(g-b))/2;
  }
  return n;
 });
 for(let i=0;i<expected.length;i++)assert(Math.abs(polygonAreas[i]-expected[i])<.12,p.floors[i].name);
 assert(expected[0]>100&&expected[0]<120&&expected[1]>2&&expected[1]<10);
 console.log({exactAreas:expected,svgAreas:polygonAreas});
});

test('only the flush upper tread is projected and labeled as 2F landing',()=>{
 const f=fixture(), get=level=>projectNativeFloorPlan(T,f,level);
 const exact=get(6), matches=p=>p.floors.filter(x=>x.landing);
 assert.deepEqual(matches(exact).map(x=>x.name),['Retail upper stair tread 18']);
 assert.match(matches(exact)[0].path,/^M.*ZM.*Z$/);
 const last=f.stairs.getObjectByName('Retail upper stair tread 18'), prev=f.stairs.getObjectByName('Retail upper stair tread 17');
 last.visible=false; assert.equal(matches(get(6)).length,0); last.visible=true;
 last.position.y-=.004; assert.equal(matches(get(6)).length,0); last.position.y+=.004;
 prev.position.y+=1/6; assert.deepEqual(matches(get(6)),matches(exact));
 assert.equal(matches(get(0)).length,0); assert.equal(matches(get(12)).length,0);
});

test('embedded 2F projector and renderer match canonical module including conditional stair legend',()=>{
 const code=readFileSync(new URL('../src/native-floor-plan.mjs',import.meta.url),'utf8');
 for(const part of code.split('export function ').slice(1))assert(html.includes('function '+part.trimEnd()));
 assert.match(html,/p\.floors\.some\(f=>f\.landing\)\?'淺綠窄條/);
 assert.match(html,/f\.landing\?'stair-landing'/);
});

test('only two visible floor-rooted low reception partitions add their true profiles above the 1F floor fill',()=>{
 const f=fixture();
 const candidates=f.hotel.children.filter(o=>{
  if(!o.isMesh||o.name!=='grand retained shell')return false;
  const b=new T.Box3().setFromObject(o);
  return Math.abs(b.min.y)<.001&&b.max.y>1.03&&b.max.y<=1.18;
 });
 assert.equal(candidates.length,2);
 const get=(y)=>projectNativeFloorPlan(T,f,y);
 const before=get(0),second=get(6);
 const withoutComponents=p=>{const {components,...other}=p;return other;};
 const count=p=>[...p.components.matchAll(/M/g)].length;
 for(const m of candidates) {
  m.visible=false;
  const result=get(0);
  assert.deepEqual(withoutComponents(before),withoutComponents(result));
  assert.equal(count(before)-count(result),8);
  assert.deepEqual(get(6),second);
  m.visible=true;
  const b=new T.Box3().setFromObject(m);
  assert.ok(Math.abs(b.max.y-1.15)<.00001);
  assert.ok(Math.abs(m.geometry.parameters.width-.18)<.00001);
 }
 const detached=new T.Mesh(new T.BoxGeometry(.18,1.12,2.58),candidates[0].material);
 detached.name='grand retained shell';detached.position.set(-29.31,.61,-10.91);f.hotel.add(detached);
 assert.deepEqual(get(0),before,'floating shape must not be drawn as a ground partition');
});
