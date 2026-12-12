import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {projectNativeTerracePlan} from '../src/native-terrace-plan.mjs';
import {mountNativeFloorPlan} from '../src/native-floor-plan.mjs';
const raw=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(raw.slice(raw.indexOf('Response(')+9,raw.lastIndexOf(',{headers:')));
const code=html.slice(html.indexOf('const mat='),html.indexOf('function view(p,t)'));
const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
const doc={createElement(){return{getContext:()=>ctx}}};
const fixture=()=>new Function('T','document',`const scene=new T.Scene();${code}
 const deck=podium.children.find(o=>o.geometry?.parameters?.radiusTop===15.3&&o.geometry?.parameters?.height===.08);
 scene.updateMatrixWorld(true);
 return {deck,basin:gardenBasin,stair:nativeGardenStair,rim:nativeTerraceRim,rear:[mainMass],authoredDatum:Y,scene};
 `)(T,doc);
const poly=d=>[...d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map(m=>m.slice(1).map(Number));
const contains=(p,x,z)=>p.reduce((inPoly,u,i)=>{
 const v=p[(i+1)%p.length];
 return ((u[1]>z)!==(v[1]>z))&&x<(v[0]-u[0])*(z-u[1])/(v[1]-u[1])+u[0]?!inPoly:inPoly;
},false);

test('authored terrace Y12 is read from currently remapped top mesh, not cloned symbolic +15 or terrain',()=>{
 const q=fixture(), p=projectNativeTerracePlan(T,q);
 assert(p.available);assert.equal(p.authoredDatum,12);assert(p.elevation>15.06&&p.elevation<15.08);
 const center=q.deck.getWorldPosition(new T.Vector3());
 const rc=new T.Raycaster(new T.Vector3(center.x,55,center.z),new T.Vector3(0,-1,0));
 assert(Math.abs(rc.intersectObject(q.deck,false)[0].point.y-p.elevation)<1e-5);
 assert(p.measures.deckArea>730&&p.measures.deckArea<736);
 assert.deepEqual(p.measures.deckBounds,[-23.1,-29.482,7.5,1.118]);
 assert.equal(projectNativeTerracePlan(T,{...q,deck:null}).available,false);
 assert(!contains(poly(p.deck),29,-86),'terrain should not become terrace floor');
 assert(html.includes(projectNativeTerracePlan.toString()));
 assert(html.includes(mountNativeFloorPlan.toString()));
 assert.match(html,/\['4F',15,20/);
 assert.match(html,/select\.value='1F'/);
 console.log({deckY:p.elevation,deckArea:p.measures.deckArea,fountainBounds:p.measures.fountainBounds,treadCount:p.treads.length,rearCount:p.rear.length,rimCount:p.rim.length});
});

test('plan projects visible rear mass without filling terrace or connecting separate stair and fountain',()=>{
 const q=fixture(),p=projectNativeTerracePlan(T,q),rear=p.rear.map(poly),bounds=p.measures.deckBounds;
 assert(p.rear.length>3&&p.rim.length>50);
 assert.equal(p.treads.length,49);
 assert(p.measures.stairElevations.at(-1)>19.9&&p.measures.stairElevations[0]>p.elevation);
 const center=q.deck.getWorldPosition(new T.Vector3());
 // Confirm the cut-out shape inside actual deck using the same section level on actual rendering bodies.
 let masked=0,free=0;
 for(let x=bounds[0]+.23;x<bounds[2];x+=.59)for(let z=bounds[1]+.19;z<bounds[3];z+=.53){
  if(!contains(poly(p.deck),x,z))continue;
  if(rear.some(d=>contains(d,x,z)))masked++;else free++;
 }
 assert(masked>5&&masked<80&&free>2200,'rear must mask only actual fringe of exposed slab');
 assert(contains(poly(p.fountain),-3.8,-10.18));
 assert(!contains(poly(p.fountain),-3.8,-4.6));
 const open=p.labels.find(l=>l.label==='露天花園地面');
 assert(open&&contains(poly(p.deck),open.x,open.z)&&!rear.some(d=>contains(d,open.x,open.z))&&!contains(poly(p.fountain),open.x,open.z));
 assert(p.labels.some(x=>x.label.includes('弧梯')));
 assert(p.labels.some(x=>x.label.includes('護欄')));
 const t0=poly(p.treads[0]), tEnd=poly(p.treads.at(-1));
 assert(t0.some(([x,z])=>Math.hypot(x,z)<6)&&tEnd.some(([x,z])=>x>8));
 // A geometry change, not any label, moves the verification envelope and projected path.
 q.basin.position.x+=1;
 const moved=projectNativeTerracePlan(T,q);
 assert.notEqual(moved.fountain,p.fountain);assert.equal(moved.deck,p.deck);
 console.log({maskedSamples:masked,freeSamples:free,worldCenter:[center.x,center.z]});
});
