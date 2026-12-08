import * as T from 'three';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {gardenStairStop,buildGardenStairStudy} from '../src/garden-stair-study.mjs';

const w=(await import('data:text/javascript;base64,'+(await readFile(new URL('../worker.js',import.meta.url))).toString('base64'))).default;
const h=await w.fetch().text(),scene=new T.Scene(),ctx={fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
const {podium,gardenBasin,stairCurve,nativeGardenStair,upperStairNative,legacyWingCBlock}=new Function('T','document','scene',h.slice(h.indexOf('const mat='),h.indexOf('function view(p,t)'))+'\nreturn {podium,gardenBasin,stairCurve,nativeGardenStair,upperStairNative,legacyWingCBlock};')(T,{createElement:()=>({getContext:()=>ctx})},scene);
const guide=new Function('stairCurve',h.slice(h.indexOf('const terraceRoute4F='),h.indexOf('/* BEGIN GENERATED GARDEN STUDY */'))+'\nreturn terraceStairGuide4F();')(stairCurve);
const deck=podium.children.find(o=>o.geometry?.parameters?.radiusTop===15.3&&o.geometry?.parameters?.height===.08);
const landing=scene.getObjectByName('upper stair north landing');
scene.updateMatrixWorld(true);
const snap=()=>{const r=[];scene.traverse(o=>{if(o.isMesh)r.push([o.id,o.parent.id,o.geometry.id,o.matrixWorld.toArray(),o.visible]);});return r;};
const original=snap();
const g=buildGardenStairStudy(T,deck,gardenBasin,nativeGardenStair,upperStairNative,landing,guide,gardenStairStop);
g.updateMatrixWorld(true);
const role=r=>g.children.find(o=>o.userData.studyRole===r);
const {x0,x1,z0,z1,wallX}=gardenStairStop;
const y=g.userData.top;
test('study uses 49 real native treads and copies support meshes without exterior mutations',()=>{
 assert.deepEqual(snap(),original);assert.equal(g.visible,false);
 const treads=g.children.filter(o=>o.userData.studyRole==='tread'),originalTreads=nativeGardenStair.filter(m=>m.geometry?.parameters?.width===3.5&&m.geometry?.parameters?.depth===.65);
 assert.equal(treads.length,49);
 for(const [a,b] of [[role('deck'),deck],[role('basin'),gardenBasin],[role('landing'),landing],...treads.map((o,i)=>[o,originalTreads[i]])]){
  assert.equal(a.geometry,b.geometry);assert.deepEqual(a.matrixWorld.toArray(),b.matrixWorld.toArray());
 }
 assert(h.includes(buildGardenStairStudy.toString()));
});
test('hidden exterior copies are visible only in the explicitly opened specimen',()=>{
 for(const mesh of nativeGardenStair)mesh.visible=false;
 try{
  const study=buildGardenStairStudy(T,deck,gardenBasin,nativeGardenStair,upperStairNative,landing,guide,gardenStairStop);
  assert.equal(study.visible,false);
  assert.equal(study.children.filter(o=>o.userData.studyRole==='tread'&&o.visible).length,49);
  assert(nativeGardenStair.every(m=>!m.visible));
 }finally{for(const mesh of nativeGardenStair)mesh.visible=true;}
});
test('turning square has native support over footprint; solid X=10 wall persists along width',()=>{
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),east=new T.Vector3(1,0,0);
 assert(Math.abs(y-20.01011236)<1e-6);
 assert(Math.abs(x1-x0-1.20)<1e-8&&Math.abs(z1-z0-1.20)<1e-8&&Math.abs(wallX-x1-.75)<1e-8);
 for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){
  ray.set(new T.Vector3(x0+i*.1,25,z0+j*.1),down);
  assert(Math.abs(ray.intersectObject(landing,false)[0]?.point.y-y)<1e-6);
 }
 for(let i=0;i<=12;i++)for(const hh of [.25,1,1.9]){
  ray.set(new T.Vector3(x1,y+hh,z0+i*.1),east);
  assert(Math.abs(ray.intersectObject(legacyWingCBlock,false)[0]?.point.x-wallX)<1e-6);
 }
 const line=role('supported center guide').geometry.attributes.position;
 assert.equal(line.count,691);
 assert(Math.abs(line.getX(line.count-1)-(x0+x1)/2)<1e-6&&Math.abs(line.getZ(line.count-1)-(z0+z1)/2)<1e-6);
});
function contacts(root,b){
 let n=0;
 root.traverse(o=>{
  if(!o.isMesh||!new T.Box3().setFromObject(o,true).intersectsBox(b))return;
  const a=o.geometry.attributes.position,ix=o.geometry.index;
  const point=k=>new T.Vector3().fromBufferAttribute(a,ix?ix.getX(k):k).applyMatrix4(o.matrixWorld);
  for(let k=0;k<(ix?.count??a.count);k+=3)if(b.intersectsTriangle(new T.Triangle(point(k),point(k+1),point(k+2)))){n++;break;}
 });return n;
}
test('turning volume clears actual native geometry; overshoot and inserted obstacle are caught',()=>{
 const b=new T.Box3(new T.Vector3(x0,y+.08,z0),new T.Vector3(x1,y+2.10,z1));
 assert.equal(contacts(scene,b),0);
 const over=b.clone();over.max.x=wallX+.05;assert(contacts(scene,over)>0);
 const plug=new T.Mesh(new T.BoxGeometry(.2,.7,.3));plug.position.set((x0+x1)/2,y+.35,(z0+z1)/2);plug.updateMatrixWorld(true);
 assert.equal(contacts(plug,b),1);
});
