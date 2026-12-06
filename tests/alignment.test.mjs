import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as T from 'three';

const raw=await readFile(new URL('../worker.js',import.meta.url));
const worker=(await import('data:text/javascript;base64,'+raw.toString('base64'))).default;
const html=await (await worker.fetch(new Request('https://preview.example/'))).text();
const code=html.slice(html.indexOf('const planToExterior='),html.indexOf('const measuredBasinY='));
const {planToExterior,exteriorToPlan,outlineClearance,meshSectionXZ}=new Function('T','S',code+'\nreturn {planToExterior,exteriorToPlan,outlineClearance,meshSectionXZ}')(T,3);
const near=(a,b,t=.0001)=>assert(Math.abs(a-b)<t,`${a} != ${b}`);

test('Alignment preserves elevation, returns a fresh point, and round trips the wing joint, podium and basement',()=>{
 const joint=[30,15,-42],b=[-31.8,-12,12.6];
 assert.deepEqual(planToExterior(joint),[10,15,-14]);assert.deepEqual(joint,[30,15,-42]);
 exteriorToPlan(planToExterior(b)).forEach((v,i)=>near(v,b[i]));
 const c=planToExterior([-7.8*3,48,-14.181793068761735*3]);
 near(c[0],-7.8);near(c[1],48);near(c[2],-14.181793068761735);
});

test('Section of world-transformed basin rejects false clearance, with crossing and distant controls',()=>{
 const parent=new T.Group();
 parent.position.set(-3.8, 0, -14.181793068761735);
 const basin=new T.Mesh(new T.CylinderGeometry(4.25,4.35,.36,32));
 basin.position.set(0,12.23,4);parent.add(basin);
 const remap=new Function(html.slice(html.indexOf('const oldLevels='),html.indexOf('scene.updateMatrixWorld(true);\nconst inv'))+'\nreturn remapY')();
 const verts=basin.geometry.attributes.position;
 for(let i=0;i<verts.count;i++)verts.setY(i,remap(verts.getY(i)+basin.position.y)-basin.position.y);
 const perimeter=meshSectionXZ(basin,15.18);
 assert.equal(perimeter.length,64);assert.equal(meshSectionXZ(basin,48).length,0);
 const guide=[[-9.739951,-28.476068],[-7.8,-4.515126]];
 const edge=outlineClearance(guide,perimeter);
 near(edge,.138947);
 assert(edge>0&&edge<.20,'centerline is clear; .40-wide envelope is not');
 assert.equal(outlineClearance([[-9,-10],[-1,-10]],perimeter),0);
 assert(outlineClearance(guide.map(([x,z])=>[x-2,z]),perimeter)>.2);
});
