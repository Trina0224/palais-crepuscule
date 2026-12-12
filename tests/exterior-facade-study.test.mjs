import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {applyExteriorFacadeStudy} from '../src/exterior-facade-study.mjs';
const raw=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const h=JSON.parse(raw.slice(raw.indexOf('Response(')+9,raw.lastIndexOf(',{headers:')));
const legacy=h.slice(h.indexOf('const mat='),h.indexOf('function view('));
const fakeCtx=new Proxy({}, {get:()=>()=>{},set:()=>true}),doc={createElement:()=>({getContext:()=>fakeCtx})};
const scene=new T.Scene();
const parts=new Function('T','scene','document',legacy+'\nreturn {mainMass,podium,podiumDetail,trim,red,cream,gold,glass,dark,wing1,portal,city:citySilhouette};')(T,scene,doc);
scene.updateMatrixWorld(true);
const all=[];
scene.traverse(o=>{if(o.isMesh)all.push({o,geo:o.geometry,world:o.matrixWorld.toArray(),visible:o.visible});});
const {changed,counts}=applyExteriorFacadeStudy(T,parts);
test('only materials of exterior meshes and visibility of tagged decorative skyline blocks are changed',()=>{
 assert.ok(h.includes(applyExteriorFacadeStudy.toString()));
 assert.ok(all.length>10000);assert.ok(changed.size>400);
 assert.ok(all.every(({o,geo,world})=>o.geometry===geo&&o.matrixWorld.toArray().every((x,i)=>x===world[i])));
 assert.deepEqual(all.filter(({o,visible})=>o.visible!==visible).map(x=>x.o),
  parts.city.filter(x=>x.userData.foregroundFaçadeHidden));
 assert.equal(parts.city.length,100);assert.equal(counts.foregroundRemoved,parts.city.filter(x=>!x.visible).length);
 assert.ok(counts.foregroundRemoved>5&&counts.foregroundRemoved<45);
 assert.equal(parts.wing1.rotation.y,-Math.PI/6);
 assert.ok(parts.portal.isGroup&&parts.podium.isGroup);
});
test('paired shaft bays reduce exposed dense contrasts without deleting any window or door',()=>{
 assert.ok(counts.quietWindows>40&&counts.strongWindows>40&&counts.neutralWindows>40);
 const a=all.filter(({o})=>o.parent?.userData.hotelRearWindow);
 assert.ok(a.length>0&&a.every(({o,visible})=>o.visible===visible));
 assert.match(h,/hidePalaceLobby1F/);
 assert.match(h,/id="walkHotelGrand1F"/);assert.match(h,/id="walkHotelArrival1F"/);assert.match(h,/id="walkRetailArrival1F"/);
 assert.match(h,/for\(const o of legacy\)o.visible=!o.userData.foregroundFaçadeHidden/);
});

