import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {buildMountainBasinSetting} from '../src/mountain-basin-setting.mjs';
const raw=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(raw.slice(raw.indexOf('Response(')+9,raw.lastIndexOf(',{headers:')));
const scene=new T.Scene();scene.fog=new T.FogExp2(0x9e819a,.006);
const grade=new T.Mesh(new T.BoxGeometry(240,.2,240),new T.MeshStandardMaterial());
grade.position.set(0,-.2,0);scene.add(grade);
const oldGrade=grade.geometry,oldLight=new T.DirectionalLight(0xffc18a,2.4);
oldLight.position.set(30,45,50);scene.add(oldLight);
const city=Array.from({length:100},()=>new T.Mesh());
city.forEach(x=>scene.add(x));
const x=buildMountainBasinSetting(T,grade,city);x.install(scene);
scene.updateMatrixWorld(true);
test('new mounted backdrop is scenery only; native grade, lights, clipping distance and modes stay intact',()=>{
 assert.ok(html.includes(buildMountainBasinSetting.toString()));
 assert.match(html,/legacy.push\(basinSetting.root\);detailObjects.push\(basinSetting.root\)/);
 assert.match(html,/document.getElementById\('basinStillLook'\).hidden=massMode\|\|planningActive\(\)/);
 assert.match(html,/if\(planningActive\(\)\|\|massMode\|\|walking5F\)return;drainPalaceOrbit\(\);view\(\[8.85,21.6301,-7.33\]/);
 assert.ok(html.indexOf('installRetailArrival1F();')<html.indexOf('basinSetting.install(scene)'));
 assert.equal(grade.geometry,oldGrade);assert.ok(grade.visible);
 assert.equal(scene.fog.density,.006);
 assert.equal(oldLight.color.getHex(),0xffc18a);assert.equal(oldLight.intensity,2.4);
 const addedLights=[];x.root.traverse(o=>{if(o.isLight)addedLights.push(o);});assert.deepEqual(addedLights,[]);
 const hit=new T.Raycaster(new T.Vector3(-7.8,.3,7.4),new T.Vector3(0,-1,0),0,.8).intersectObject(grade,false)[0];
 assert.ok(hit&&Math.abs(hit.point.y+.1)<1e-8);
 assert.ok(city.every(o=>o.userData.foregroundFaçadeHidden&&!o.visible));
 assert.ok(x.metrics.terrainVertices>7500);
});
test('instanced city is distant and below the estate, with rooftop sight interest in the proven west wedge',()=>{
 assert.ok(x.metrics.skylineBlocks>250);
 assert.ok(x.metrics.nearest>140);assert.ok(x.metrics.minY< -15&&x.metrics.maxY<-.1);
 const matrix=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion();
 let roofs=0;
 for(let i=0;i<x.city.count;i++){
  x.city.getMatrixAt(i,matrix);matrix.decompose(pos,q,scale);
  const dx=pos.x-8.85,dz=pos.z+7.33;
  const a=Math.atan2(dx,-dz)*180/Math.PI,p=Math.atan2(pos.y+scale.y/2-21.6301,Math.hypot(dx,dz))*180/Math.PI;
  if(a>=-89.3&&a<=-81.3&&p>=-8&&p<=-4)roofs++;
 }
 assert.ok(roofs>=4,'measured clear window misses skyline roofs');
 console.log({westWindowRoofs:roofs,...x.metrics});
});

