import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {applyExteriorFacadeStudy} from '../src/exterior-facade-study.mjs';
import {applyPalaceArrivalCrownStudy} from '../src/palace-arrival-crown-study.mjs';
const raw=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const h=JSON.parse(raw.slice(raw.indexOf('Response(')+9,raw.lastIndexOf(',{headers:')));
const native=h.slice(h.indexOf('const mat='),h.indexOf('function view('));
const model=h.slice(h.indexOf('const lobby1FSpec='),h.indexOf('function unionArea6F'));
const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
const f=new Function('T','document',`const scene=new T.Scene();${native}${model}
 return {scene,mainMass,podium,podiumDetail,trim,red,cream,gold,glass,dark,city:citySilhouette,
 wing1,wing1Trim,wing1ArrivalBlock,hotelRearFacade,buildHotelArrival1F,buildHotelGrandSpecimen,
 hotelArrival1FSpec,lobby1FSpec,reception1FSpec,buildPalaceLobby1F,addPalaceReception1F,makePalaceReceptionWalk1F,
 buildRetailArrival1F,retailArrival1FSpec};`)(T,{createElement(){return {getContext:()=>ctx};}});
const s=f.buildHotelArrival1F(T,f.wing1,f.wing1ArrivalBlock,f.hotelRearFacade,f.scene.children,
 f.hotelArrival1FSpec,f.lobby1FSpec,f.reception1FSpec,f.buildPalaceLobby1F,f.addPalaceReception1F,f.makePalaceReceptionWalk1F);
const grand=f.buildHotelGrandSpecimen(T,{scene:f.scene,wing:f.wing1,wingTrim:f.wing1Trim,side:s});
grand.install();
const retail=f.buildRetailArrival1F(T,f.scene,f.podium,f.podiumDetail,f.retailArrival1FSpec);
f.scene.updateMatrixWorld(true);
const source={...f,grandRoot:grand.root};
applyExteriorFacadeStudy(T,source);
const before=[];
f.scene.traverse(o=>{if(o.isMesh)before.push({o,geo:o.geometry,m:o.material,w:o.matrixWorld.clone(),visible:o.visible});});
test('exact candidate changes only bounded materials and restores them',()=>{
 const trial=applyPalaceArrivalCrownStudy(T,source);
 assert.ok(h.includes(applyPalaceArrivalCrownStudy.toString()));
 assert.ok(trial.counts.crown>20);assert.equal(trial.counts.portal,7);assert.equal(trial.counts.paving,2);
 assert.ok(trial.counts.podiumSeam>90);
 assert.ok(before.every(({o,geo,w,visible})=>o.geometry===geo&&o.matrixWorld.equals(w)&&o.visible===visible));
 const changed=before.filter(({o,m})=>o.material!==m);
 assert.equal(changed.length,Object.values(trial.counts).reduce((a,b)=>a+b));
 const retailActual=o=>{
  if(o.name==='Retail solid door header'||o.name==='Unchanged original podium top disc')return true;
  for(let x=o;x;x=x.parent)if(x===retail.root)return true;
  return false;
 };
 assert.ok(before.some(({o})=>retailActual(o)));
 assert.ok(before.filter(({o})=>retailActual(o)).every(({o,m})=>o.material===m));
 assert.ok(grand.allowed(-33.75,22.1));assert.equal(retail.supports,871);
 trial.restore();assert.ok(before.every(({o,m})=>o.material===m));
 console.log(trial.counts);
});
