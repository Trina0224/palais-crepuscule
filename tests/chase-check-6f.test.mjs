import * as T from 'three';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {checkChase6F} from '../src/chase-check-6f.mjs';
const w=(await import('data:text/javascript;base64,'+(await readFile(new URL('../worker.js',import.meta.url))).toString('base64'))).default;
const html=await w.fetch().text();
const scene=new T.Scene();
const ctx={roundRect(){},fill(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},clearRect(){},measureText(){return {width:100}}};
const doc={createElement:()=>({getContext:()=>ctx})};
const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const B=new Function('T','scene','document',part('const mat=','function view(p,t)')+part('/* v0.14 schematic','const planToExterior=')+
 "return {floors,legacyWingCBlock,section5F,elevatorCore,levels,box,mat,bathStudy5F,checkChase6F,buildElevatorCore};")(T,scene,doc);
const terms=B.bathStudy5F.chase;
const [f5,f6]=['5F','6F'].map(id=>B.floors.find(f=>f.id===id));
const core=B.buildElevatorCore(T,B.elevatorCore,B.section5F,B.levels,B.legacyWingCBlock,{box:B.box,mat:B.mat});
const check=(p=terms)=>B.checkChase6F(T,p,f5,f6,core,B.legacyWingCBlock,3);
const close=(x,y)=>assert(Math.abs(x-y)<1e-6, x+' ≠ '+y);
test('replays geometry with authoritative renderer: no native route or slab under the chase',()=>{
 assert.equal(checkChase6F.toString(),B.checkChase6F.toString());
 const q=check();console.log('6F projected check',q);
 close(q.area,.98);close(q.nativeSouthGap,7.36);
 assert.equal(q.nativeSlab,0);assert.equal(q.nativeFrame,0);assert.equal(q.nativeRoute,0);assert(q.shell);
 close(q.projectedSlab,.98);assert.equal(q.projectedBeam,0);assert.equal(q.projectedCore,0);assert.equal(q.projectedRoute,0);
});
test('shifted footprint intersects actual 6F core support and route',()=>{
 const p={west:11.9,east:12.4,north:-4.9,south:-3.9},q=check(p);
 close(q.nativeSlab,.50);assert(q.nativeRoute>0);assert.equal(q.nativeSouthGap,0);
});
test('real shaft void and edge contact are not treated as coverage',()=>{
 const shaft={west:11.4,east:12.4,north:-12.5,south:-11.5};
 assert.equal(check(shaft).nativeSlab,0);
 const touching={west:11.95,east:12.3,north:.4,south:1.4};
 assert.equal(check(touching).nativeSlab,0);
});
test('independent controls detect inserted mapped beam, core and route only in their own classes',()=>{
 const before=check();
 const slope=(label,x,y,z,group,tag)=>{
  const m=new T.Mesh(new T.BoxGeometry(.6,.16,.6));m.position.set(x,y,z);m.userData[tag]=label;group.add(m);return m;
 };
 const x=(terms.west+terms.east)/2*3,z=(terms.north+terms.south)/2*3;
 const beam=slope('beam',x,24.2,z,f5.group,'structure');
 const column=slope('column',x,25.0,z,f6.group,'structure');
 const route=slope('route',x,24.55,z,f6.routeGuide,'marker');
 try{
  const q=check();
  assert.equal(q.projectedBeam,before.projectedBeam+1);
  assert.equal(q.projectedCore,before.projectedCore+1);
  assert.equal(q.projectedRoute,before.projectedRoute+1);
  close(q.projectedSlab,before.projectedSlab);
  assert.equal(q.nativeSlab,0);
 }finally{beam.removeFromParent();column.removeFromParent();route.removeFromParent();}
});
