import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';
import {lobby1FSpec,buildPalaceLobby1F,auditPalaceLobby1F} from '../src/palace-lobby-1f.mjs';
const src=await readFile(new URL('../worker.js',import.meta.url));
const {default:worker}=await import('data:text/javascript;base64,'+src.toString('base64'));
const js=(await worker.fetch().text()).match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const fixture=new Function('T',`
 const mainMass=new T.Group(),trim=new T.Group();
 ${js.match(/^const corner=new T.Vector3.*$/m)[0]}
 ${js.slice(js.indexOf('const lobby1FSpec='),js.indexOf('/* END GENERATED ROOM DATA */')).split('function buildReceiving6F(')[0]}
 return {wing1,lobby1FSpec,buildPalaceLobby1F,auditPalaceLobby1F};
`)(T);
const s=fixture.lobby1FSpec,make=()=>fixture.buildPalaceLobby1F(T,fixture.wing1,s);
const close=(a,b)=>assert(Math.abs(a-b)<1e-5,`${a} != ${b}`);
const hit=(g,objs,a,b)=>{
 g.updateWorldMatrix(true,true);
 const x=g.localToWorld(new T.Vector3(...a)),y=g.localToWorld(new T.Vector3(...b));
 return new T.Raycaster(x,y.clone().sub(x).normalize(),0,x.distanceTo(y)).intersectObjects(objs,false);
};
test('1F cutaway uses the actual native 120° wing anchor; route and turning patch rest on one physical Y0 slab',()=>{
 assert.deepEqual(s,lobby1FSpec);assert.equal(fixture.buildPalaceLobby1F.toString(),buildPalaceLobby1F.toString());
 assert.equal(fixture.auditPalaceLobby1F.toString(),auditPalaceLobby1F.toString());
 const g=make(),a=fixture.auditPalaceLobby1F(T,g,s),f=g.getObjectByName('physical slab');
 assert.equal(g.parent,null);assert.equal(g.visible,false);assert.equal(g.scale.x,1);
 assert.deepEqual(g.position.toArray(),fixture.wing1.position.toArray());close(g.rotation.y,fixture.wing1.rotation.y);
 assert.deepEqual(g.userData,{datum:0,standalone:true,walkable:false,operable:false,exteriorConnection:false});
 close(a.floorArea,70.68);a.turn.forEach(t=>close(t,1.2));close(a.edgeSetback,1.30);close(a.clearHead,2.48);
 assert.equal(g.children.filter(o=>o.userData.palace1F==='physical slab').length,1);
 for(const [x,X,z,Z] of [...s.routes,s.turn])for(let i=0;i<=24;i++)for(let j=0;j<=24;j++){
  const xx=x+(X-x)*i/24,zz=z+(Z-z)*j/24;
  close(hit(g,[f],[xx,.25,zz],[xx,-.16,zz])[0]?.point.y,0);
 }
 assert(hit(g,[f],[-26,.25,-.74],[-26,-.16,-.74]).length===0);
 const frame=g.children.filter(o=>/portal/.test(o.name));
 for(const x of [-25.58,-25,-24.42]){
  assert.equal(hit(g,frame,[x,2.10,-7.80],[x,2.10,-7.20]).length,0);
  assert(hit(g,frame,[x,2.55,-7.80],[x,2.55,-7.20]).length>0);
 }
 for(const x of [-26.0,-24.0])assert(hit(g,frame,[x,1.0,-7.80],[x,1.0,-7.20]).length>0);
 const edge=g.getObjectByName('closed waiting edge');
 for(let i=0;i<=30;i++)for(const y of [.10,.52,1.05]){
  const x=-29.39+(6.18*i/30);
  assert(hit(g,[edge],[x,y,-1.26],[x,y,-.72]).length>0);
 }
});
test('1F validation fails on decoration-only floor, step, duplicate mesh, blocked portal, low head or missing barrier',()=>{
 const g=make(),run=()=>fixture.auditPalaceLobby1F(T,g,s);
 const slab=g.getObjectByName('physical slab');slab.userData.palace1F='route paint';
 assert.throws(run,/one actual floor slab/);slab.userData.palace1F='physical slab';
 slab.position.y+=.10;assert.throws(run,/one actual floor slab/);slab.position.y-=.10;
 const clone=slab.clone();g.add(clone);assert.throws(run,/one actual floor slab/);clone.removeFromParent();
 const stop=new T.Mesh(new T.BoxGeometry(.08,.33,.05));stop.position.set(-25,.165,-5);g.add(stop);
 assert.throws(run,/lacks continuous/);stop.removeFromParent();
 const head=g.getObjectByName('portal lintel');head.position.y-=.45;
 assert.throws(run,/physical internal opening/);head.position.y+=.45;
 const edge=g.getObjectByName('closed waiting edge');edge.removeFromParent();assert.throws(run,/continuous physical barrier/);
 const misplaced=fixture.wing1.clone();misplaced.position.z+=.1;
 assert.throws(()=>fixture.buildPalaceLobby1F(T,misplaced,s),/anchor drift/);
});
