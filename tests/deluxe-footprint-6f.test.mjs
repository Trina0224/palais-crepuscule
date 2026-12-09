import * as T from 'three';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {studyDeluxe,topPolygons,supportedArea} from '../src/deluxe-footprint-6f.mjs';
import {loadDeluxeInputs} from '../scripts/audit-deluxe-6f.mjs';

const close=(x,y)=>assert(Math.abs(x-y)<1e-5,`${x} != ${y}`);
const y=24.5;
const patch=(x0,x1,z0,z1,top=y,role='slab')=>{
 const m=new T.Mesh(new T.BoxGeometry(x1-x0,.24,z1-z0));
 m.position.set((x0+x1)/2,top-.12,(z0+z1)/2);m.userData.receivingRole=role;return m;
};
const registered=(datum=y,type='receiving')=>{
 const g=new T.Group();g.userData.native6F=type;g.userData.datum=datum;return g;
};

test('actual C-wing geometry cannot support 65m² at the required 6F datum',async()=>{
 const inputs=await loadDeluxeInputs(),r=studyDeluxe(T,inputs);
 assert.equal(r.status,'no-fit-current-modeled-support');
 close(r.grossBay,60.06);close(r.upper,60.06);close(r.remaining,46.228);
 close(r.northCoreSupply,66.095);close(r.reserveCoverage,.98);
 assert.deepEqual(r.opaqueShellExtent,[0,48]);close(r.shellTop,0);close(r.legacyCoincidentUpperFaces,0);
 const [one,two]=r.measurements;
 close(one.nominalNet,68.9724);close(one.sameLevelSupport,28.3122);close(one.afterProtected,25.2337);
 assert(one.guardHits>=1);assert(one.path[0].solidHits>0);close(one.path[0].area,6.9);close(one.path[0].support,5.04);
 close(two.nominalNet,76.4014);close(two.sameLevelSupport,.0321);close(two.afterProtected,0);
 assert(two.guardHits>=1);close(two.path[1].support,0);
 close(r.eastInfill.area,40.6602);close(r.eastInfill.upperAfterProtectedIfSpanned,65.8939);close(r.eastInfill.existingNorthEndBypass,.30);
 assert(r.eastInfill.model5FUnderlay>0&&r.eastInfill.model5FUnderlay<=r.eastInfill.area+1e-6);
 const slab=inputs.receiving.bay.children.find(o=>o.userData.receivingRole==='slab');
 slab.removeFromParent();
 assert.equal(studyDeluxe(T,inputs).upper,0,'missing receiving floor must not get support from shell, 5F or overlays');
});

test('a positive native slab is discovered; duplicate references, guide overlays and wrong floors cannot create guest area',async()=>{
 const inputs=await loadDeluxeInputs(),ok=registered(),wrong=registered(20),unregistered=registered(y,'guide');
 ok.add(patch(17,21,1,3),patch(17,21,1,3),patch(17,21,1,3,20),patch(17,21,3,4,y,'route'));
 wrong.add(patch(17,21,5,8));unregistered.add(patch(17,21,5,8));
 const r=studyDeluxe(T,{...inputs,extra:[ok,ok,wrong,unregistered]});
 close(r.upper,68.06);
 assert.equal(r.status,'requires-full-geometry-gates','65m² gross passing is not a room acceptance');
 close(r.reserveCoverage,.98);
});

test('projected area clips in world coordinates and subtracts overlapping restrictions only once',()=>{
 const a=patch(0,4,0,4);a.position.x+=2;
 const low=patch(2,6,0,4,20),coincident=patch(2,6,0,4);
 const m=topPolygons(T,[a,low,coincident,a],y);
 close(supportedArea(m,[0,10,-1,5]),16);
 close(supportedArea(m,[2,6,0,4],[[2,4,0,2],[3,5,0,2]]),10);
 close(supportedArea(m,[3,5,1,3]),4);close(supportedArea(m,[0,2,0,4]),0);
});
