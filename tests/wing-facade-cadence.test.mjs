import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {applyExteriorFacadeStudy} from '../src/exterior-facade-study.mjs';
import {applyWingFacadeCadence} from '../src/wing-facade-cadence.mjs';
const raw=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const h=JSON.parse(raw.slice(raw.indexOf('Response(')+9,raw.lastIndexOf(',{headers:')));
const code=h.slice(h.indexOf('const mat='),h.indexOf('function view('));
const context=new Proxy({}, {get:()=>()=>{},set:()=>true});
const f=new Function('T','document',`const scene=new T.Scene();${code}
 return {scene,mainMass,podium,podiumDetail,trim,hotelRearFacade,eastFacade,red,cream,gold,glass,dark,city:citySilhouette};`)(T,{createElement:()=>({getContext:()=>context})});
f.scene.updateMatrixWorld(true);applyExteriorFacadeStudy(T,f);
const all=[];
f.scene.traverse(o=>{if(o.isMesh)all.push({o,m:o.material,g:o.geometry,w:o.matrixWorld.clone(),v:o.visible});});
test('rear and long-wing trim only, all geometry, visibility, apertures and earlier detailing retained',()=>{
 const d=applyWingFacadeCadence(T,f);
 assert.ok(h.includes(applyWingFacadeCadence.toString()));
 assert.ok(d.counts.rear>200&&d.counts.longWing>200);
 assert.ok(d.counts.accentGroups>35&&d.counts.quietGroups>20);
 assert.ok(all.every(({o,g,w,v})=>o.geometry===g&&o.matrixWorld.equals(w)&&o.visible===v));
 const change=all.filter(({o,m})=>o.material!==m);
 assert.equal(change.length,d.counts.rear+d.counts.longWing);
 const isWithin=o=>{for(;o;o=o.parent)if(o===f.hotelRearFacade||o===f.eastFacade)return true;return false;};
 const tier=o=>{for(let q=o;q;q=q.parent){const x=q.userData.facadeBay??q.userData.facadeTrim;if(x)return x.tier;}
  if(o.geometry.parameters?.height===.18&&o.geometry.parameters?.depth===.52&&!o.userData.hotelRearPlinth)
   return [10.62,15.12,20.12,24.62,29.12].findIndex(y=>Math.abs(o.position.y-y)<1e-7)+2;
 };
 assert.ok(change.every(({o})=>isWithin(o)&&tier(o)>=2&&tier(o)<=6));
 assert.ok(all.filter(({o})=>o.parent?.userData.hotelRearWindow).every(({o,m})=>o.material===m));
 d.restore();assert.ok(all.every(({o,m})=>o.material===m));
 console.log(d.counts);
});

