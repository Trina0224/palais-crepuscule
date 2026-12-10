import * as T from 'three';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {loadDeluxeInputs} from '../scripts/audit-deluxe-6f.mjs';
import {studyEastReturn} from '../src/east-return-6f.mjs';
const close=(a,b)=>assert(Math.abs(a-b)<1e-5,`${a} != ${b}`);

test('existing guard and unsupported 1.2m east return reject the nominal 65m² infill',async()=>{
 const m=studyEastReturn(T,await loadDeluxeInputs());
 assert.equal(m.status,'no-fit-preserving-current-solids');close(m.clearance,1.2);
 const [a,b]=m.diagnostic;
 for(const r of m.diagnostic){assert.deepEqual(r.blockers,[]);close(r.lowerUnderlay,r.area);}
 close(a.area,7.26);close(a.modeled,4.92);close(a.evenWithInfill,4.92);
 close(b.area,3.12);close(b.modeled,0);close(b.evenWithInfill,.852);
 close(m.cap.total,65.8939);close(m.cap.afterEntrySleeve,65.0419);close(m.cap.afterEntryAndSamplePartition,64.4281);
 close(m.cap.northOpening,.21);close(m.cap.southOpening,0);close(m.cap.eastOnlyCeiling,40.6602);
 assert(m.shafts.every(s=>s.support<1e-5));close(m.chase,.98);
});

test('same-height scan rejects ornamental facade bands; alternative 5F trial has real full-area support and clear sweeps',async()=>{
 const m=studyEastReturn(T,await loadDeluxeInputs());
 const q=m.alternativesAtSameLevel;
 assert.deepEqual(q.registered.map(o=>o.id),['elevator core','C receiving bay']);
 assert.equal(q.legacyTrimBands.count,6);close(q.legacyTrimBands.depth,.72);close(q.legacyTrimBands.union,95.853917929);
 close(q.unresolvedLegacyTop,0);close(q.lowerTrialAt6F,0);
 const r=m.alternative5.find(x=>x.room==='5F-C-02');
 close(r.nextDatum,20);close(r.net,76.4014);close(r.existingSupport,r.net);close(r.opening,1.6);
 for(const s of r.access){close(s.support,s.area);assert.deepEqual(s.blockers,[]);}
});

test('an actual obstruction in the clear-headroom envelope is detected without touching support',async()=>{
 const src=await loadDeluxeInputs();
 const b=new T.Mesh(new T.BoxGeometry(.40,1.5,.40));
 b.position.set(17.6,25.7,.05);b.userData.receivingRole='edge-guard';src.receiving.bay.add(b);
 const r=studyEastReturn(T,src);
 assert.deepEqual(r.diagnostic[0].blockers,[]);
 assert.deepEqual(r.diagnostic[1].blockers,['edge-guard']);
 close(r.diagnostic[1].evenWithInfill,.852);
});
