import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {collectPalaceOverviewProjection,fitPalaceOverview} from '../src/palace-overview-frame.mjs';
const raw=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const html=JSON.parse(raw.slice(raw.indexOf('Response(')+9,raw.lastIndexOf(',{headers:')));
const code=html.slice(html.indexOf('const mat='),html.indexOf('function view('));
const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
const native=new Function('T','document',`const scene=new T.Scene();${code}
 return {scene,mainMass,podium,podiumDetail,trim,nativeGardenStair};`)(T,{createElement:()=>({getContext:()=>ctx})});
native.scene.updateMatrixWorld(true);
const meshes=[];native.scene.traverse(o=>{if(o.isMesh)meshes.push([o,o.geometry,o.matrixWorld.clone(),o.visible]);});
const sample=collectPalaceOverviewProjection(T,
 [native.mainMass,native.podium,native.trim,native.podiumDetail,...native.nativeGardenStair]);
const real=[
 [1100,760,144],[390,844,250],[320,680,256],[430,932,230],[844,390,185]
];
test('perspective envelope fully fits the original architecture and measured toolbar margins at varied aspects',()=>{
 assert.ok(sample.meshes>10000&&sample.points.length>100000);
 const p=new T.Vector3();
 for(const [width,height,hudBottom] of real){
  const fit=fitPalaceOverview(T,sample,{width,height,hudBottom});
  assert.ok(fit&&fit.distance<250);
  assert.ok(fit.orbitLimit>=150&&fit.orbitLimit>=fit.distance);
  const camera=new T.PerspectiveCamera(58,width/height,.1,350);camera.position.copy(fit.position);
  camera.lookAt(fit.target);camera.updateMatrixWorld(true);
  let left=Infinity,right=0,top=Infinity,bottom=0;
  for(let j=0;j<sample.points.length;j+=3){
   p.copy(sample.anchor).addScaledVector(sample.right,sample.points[j])
    .addScaledVector(sample.up,sample.points[j+1]).addScaledVector(sample.back,sample.points[j+2]).project(camera);
   const x=width*(1+p.x)/2,y=height*(1-p.y)/2;
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  const b=fit.safeFrame;
  assert.ok(left>=b.left-.01&&right<=b.right+.01&&top>=b.top-.01&&bottom<=b.bottom+.01,
   JSON.stringify({width,height,left,right,top,bottom,b}));
  assert.ok(top>hudBottom+12);
 }
 assert.ok(fitPalaceOverview(T,sample,{width:0,height:760})===null);
});
test('scaling pass changes no mesh identities, world transforms or visibility and only leases temporary radius',()=>{
 assert.ok(meshes.every(([o,g,w,v])=>o.geometry===g&&o.matrixWorld.equals(w)&&o.visible===v));
 for(const f of [collectPalaceOverviewProjection,fitPalaceOverview])assert.ok(html.includes(f.toString()));
 assert.match(html,/if\(overviewLease&&orbit.maxDistance===overviewLease.fittedLimit\)orbit.maxDistance=overviewLease.oldLimit/);
 assert.match(html,/if\(!overviewPose\|\|planningActive\(\)\|\|massMode\|\|walking5F\)return/);
 assert.match(html,/syncHotelArrivalButton\(\);\n const hudBottom=document.getElementById\('ui'\)/);
 assert.match(html,/cam.position.distanceToSquared\(overviewPose.position\)<1e-10/);
});

