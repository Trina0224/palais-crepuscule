import * as T from 'three';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {checkChase6F,unionArea6F} from '../src/chase-check-6f.mjs';
import {buildReceiving6F} from '../src/receiving-bay-6f.mjs';
const w=(await import('data:text/javascript;base64,'+(await readFile(new URL('../worker.js',import.meta.url))).toString('base64'))).default;
import {buildGuestFit6F} from '../src/guest-fit-6f.mjs';
import {buildGuestEntry6F} from '../src/guest-entry-6f.mjs';
const html=await w.fetch().text();
const scene=new T.Scene();
const ctx={roundRect(){},fill(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},clearRect(){},measureText(){return {width:100}}};
const doc={createElement:()=>({getContext:()=>ctx})};
const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const B=new Function('T','scene','document',part('const mat=','function view(p,t)')+part('/* v0.14 schematic','const planToExterior=')+
 "return {floors,legacyWingCBlock,section5F,elevatorCore,levels,box,mat,bathStudy5F,checkChase6F,buildElevatorCore,buildReceiving6F,buildGuestEntry6F,buildGuestFit6F,buildConnected5F,buildBathStudy5F,eastFacade,mesh};")(T,scene,doc);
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
const helpers={box:B.box,mesh:B.mesh,mat:B.mat};
const buildLower=()=>B.buildConnected5F(T,B.section5F,B.elevatorCore,B.eastFacade,B.levels,B.legacyWingCBlock,helpers);
const shelf=(a,b,role,z0=terms.north,z1=terms.south)=>{
 const m=new T.Mesh(new T.BoxGeometry(b-a,.24,z1-z0));
 m.position.set((a+b)/2,24.38,(z0+z1)/2);m.userData.receivingRole=role;return m;
};
const reg=()=>{const g=new T.Group();g.userData={native6F:'receiving',datum:24.5};return g;};
const read=(foot,attachments)=>B.checkChase6F(T,foot,f5,f6,core,B.legacyWingCBlock,3,attachments);
test('coincident actual half slabs count once and disjoint actual halves fully cover 0.98 m²',()=>{
 const x=(terms.west+terms.east)/2,a=reg(),b=reg();
 a.add(shelf(terms.west,x,'slab'),shelf(terms.west,x,'slab'));
 close(read(terms,[a]).nativeSlab,.49);
 b.add(shelf(x,terms.east,'slab'));
 close(read(terms,[a,b]).nativeSlab,.98);
 const A=[[0,0],[2,0],[0,2]],C=[[0,0],[2,0],[2,2]];
 close(unionArea6F([A,C]),3);
});
test('same-level sibling slab and route register once; overlay and wrong datum are excluded',()=>{
 const x=(terms.west+terms.east)/2,a=reg(),b=reg(),overlay=new T.Group();
 a.add(shelf(terms.west,x,'slab'),shelf(terms.west,x,'route'),shelf(x,terms.east,'guide'));
 b.userData.datum=20;b.add(shelf(x,terms.east,'slab'),shelf(x,terms.east,'route'));
 overlay.add(shelf(x,terms.east,'slab'));
 const joined=new T.Group();joined.add(core,a,b,overlay);joined.updateMatrixWorld(true);
 const q=read(terms,[a,a,b,overlay]);
 close(q.nativeSlab,.49);assert.equal(q.nativeRoute,1);
 close(read(terms,[]).nativeSlab,0);
});
const BBox=m=>new T.Box3().setFromObject(m,true);
const gather=(g,f)=>{const a=[];g.traverse(o=>{if(o.isMesh&&f(o))a.push(o);});return a;};
const hit=(a,x,z)=>{const ray=new T.Raycaster(new T.Vector3(x,24.75,z),new T.Vector3(0,-1,0),0,.6);return ray.intersectObjects(a,false)[0]?.point.y;};
const overlap=(a,b)=>['x','y','z'].every(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])>1e-6);
test('actual receiving assembly has supported seam, clean 1.20 m path, intact shaft voids and solid reservation',()=>{
 assert.equal(B.buildReceiving6F.toString(),buildReceiving6F.toString());
 const lower=buildLower(),native=B.buildElevatorCore(T,B.elevatorCore,B.section5F,B.levels,B.legacyWingCBlock,helpers);
 const {root,bay}=B.buildReceiving6F(T,B.elevatorCore,B.section5F,B.bathStudy5F,native,lower);root.updateMatrixWorld(true);
 assert.equal(root.visible,false);assert.equal(root.userData.walkable,false);assert.equal(root.userData.operable,false);
 const r=o=>o.userData.receivingRole, n=native.children.find(o=>o.userData.floor==='6F');
 const oldSlabs=gather(n,o=>o.userData.core==='slab'),newSlabs=gather(bay,o=>r(o)==='slab'),all=[...oldSlabs,...newSlabs];assert.equal(newSlabs.length,1);
 close(BBox(newSlabs[0]).min.z,B.elevatorCore.footprint.south);
 for(const y of oldSlabs){assert(!overlap(BBox(y),BBox(newSlabs[0])));}
 const span=root.userData.sweep;
 close(span[0][1]-span[0][0],1.2);close(span[1][3]-span[1][2],1.2);close(span[2][1]-span[2][0],1.2);
 const seams=[B.elevatorCore.footprint.south-.001,B.elevatorCore.footprint.south+.001];
 for(const z of seams)for(const x of [11.55,12.15,12.75])close(hit(all,x,z),24.5);
 assert.equal(hit(oldSlabs,12.15,5),undefined,'removed design must be unsupported');
 const headroom=()=>gather(root,o=>(r(o)==='edge-guard'||r(o)==='obstruction'||['jamb','header','vestibule-return','rear-wall','shaft-edge'].includes(o.userData.core))).map(BBox);
 for(const [x0,x1,z0,z1] of span){
  assert(!headroom().some(b=>overlap(b,new T.Box3(new T.Vector3(x0,24.55,z0),new T.Vector3(x1,26.6,z1)))));
  for(let i=0;i<=16;i++)for(let j=0;j<=16;j++)close(hit(all,x0+(x1-x0)*i/16,z0+(z1-z0)*j/16),24.5);
 }
 for(const a of B.elevatorCore.shafts)assert.equal(hit(all,a.center,a.front-.3),undefined);
 const q=B.checkChase6F(T,terms,f5,f6,native,B.legacyWingCBlock,3,[bay,bay]);close(q.nativeSlab,.98);assert.equal(q.nativeRoute,0);
 const near={west:11.8,east:12.5,north:1,south:2};
 const q2=B.checkChase6F(T,near,f5,f6,native,B.legacyWingCBlock,3,[bay,bay]);assert.equal(q2.nativeRoute,1);
 const blocker=new T.Mesh(new T.BoxGeometry(.3,.4,.4));blocker.position.set(12.15,25,2.2);blocker.userData.receivingRole='obstruction';bay.add(blocker);
 const b=span[0];assert(headroom().some(ob=>overlap(ob,new T.Box3(new T.Vector3(b[0],24.55,b[2]),new T.Vector3(b[1],26.6,b[3])))));blocker.removeFromParent();
 const bathBase=buildLower(),bath=B.buildBathStudy5F(T,B.section5F,B.bathStudy5F,bathBase);bath.updateMatrixWorld(true);
 const supports=gather(lower,o=>(o.userData.core??o.userData.pilot)==='slab');
 const extra=gather(bath,o=>!/slab|floor|route|sill|guide|envelope|interface/.test(o.userData.bathRole??o.userData.pilot??o.userData.core??'')).map(BBox);
 const usedPaths=gather(bathBase,o=>o.userData.pilot==='route').concat(gather(bath,o=>/guide|turn envelope/.test(o.userData.bathRole??''))).map(BBox);
 const posts=gather(bay,o=>r(o)==='bearing-post'),beams=gather(bay,o=>r(o)==='bearing-beam').map(BBox);assert.equal(posts.length,4);
 for(const m of posts){
  const pb=BBox(m), ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.3);
  for(const x of [pb.min.x,pb.max.x])for(const z of [pb.min.z,pb.max.z]){
   ray.ray.origin.set(x,20.15,z);close(ray.intersectObjects(supports,false)[0]?.point.y,20);
  }
  assert(!extra.some(a=>overlap(a,pb)),'bearing interferes with 5F partition, bed or chase');
  assert(!usedPaths.some(a=>overlap(a,pb)),'bearing intrudes in existing 5F circulation');
  const mid=pb.getCenter(new T.Vector3());
  assert(beams.some(a=>Math.abs(pb.max.y-a.min.y)<1e-6&&a.min.x<mid.x&&a.max.x>mid.x&&a.min.z<mid.z&&a.max.z>mid.z));
 }
 for(const b of beams)close(b.max.y,BBox(newSlabs[0]).min.y);
});

test('native guest branch is supported continuously and enters a real swept doorway beside the separate service path',()=>{
 assert.equal(B.buildGuestEntry6F.toString(),buildGuestEntry6F.toString());
 const spec=B.elevatorCore,native=B.buildElevatorCore(T,spec,B.section5F,B.levels,B.legacyWingCBlock,helpers);
 const lower=buildLower(),receiving=B.buildReceiving6F(T,spec,B.section5F,B.bathStudy5F,native,lower);
 const g=B.buildGuestEntry6F(T,spec,receiving),{root,bay}=receiving;
 root.updateMatrixWorld(true);
 assert(!g.visible&&!g.userData.walkable&&!g.userData.operable);
 const story=native.children.find(o=>o.userData.floor==='6F');
 const coreSlabs=gather(story,o=>o.userData.core==='slab'),baySlabs=gather(bay,o=>o.userData.receivingRole==='slab');
 const all=[...coreSlabs,...baySlabs],{sweep,door,room,centerline,independentBranch}=g.userData;
 const box=(u,v,a,b,lo=24.50,hi=26.65)=>new T.Box3(new T.Vector3(u,lo,a),new T.Vector3(v,hi,b));
 const checkVolumes=(exclude=null)=>gather(root,o=>o!==exclude&&
  (['jamb','header','room-wall','obstruction'].includes(o.userData.guestEntryRole)||
   o.userData.receivingRole==='edge-guard'||
   ['jamb','header','vestibule-return','rear-wall','shaft-edge','shaft-side-rail'].includes(o.userData.core))).map(BBox);
 const clear=()=>sweep.every(([u,v,a,b])=>!checkVolumes().some(m=>overlap(m,box(u,v,a,b,24.55,26.65))));
 assert(clear(),'full 1.20 m swept footprint has continuous headroom');
 close(sweep[0][1]-sweep[0][0],1.2);close(sweep[1][3]-sweep[1][2],1.2);
 assert(centerline[0][1]<spec.footprint.south&&centerline.at(-1)[0]>room.west);
 assert(centerline.at(-1)[1]>room.north&&centerline.at(-1)[1]<room.south);
 const coreGuide=gather(story,o=>o.userData.core==='route').map(BBox);
 assert(coreGuide.some(m=>m.containsPoint(new T.Vector3(centerline[0][0],24.522,centerline[0][1]))));
 for(const [u,v,a,b] of sweep)
  for(let i=0;i<=24;i++)for(let j=0;j<=24;j++)close(hit(all,u+(v-u)*i/24,a+(b-a)*j/24),24.5);
 for(const z of [.399,.401])for(const x of [11.55,12.15,12.75])close(hit(all,x,z),24.5);
 assert.equal(hit(coreSlabs,14.1,2.1),undefined,'removing receiving floor leaves doorway unsupported');
 const volume=box(...independentBranch), reserve=box(terms.west,terms.east,terms.north,terms.south);
 for(const r of root.userData.sweep)assert(!overlap(box(...r),volume));
 assert(sweep.every(r=>!overlap(box(...r),reserve)));
 assert(!overlap(box(room.west,room.east,room.north,room.south),reserve));
 for(const a of spec.shafts)assert.equal(hit(all,a.center,a.front-.3),undefined);
 const q=B.checkChase6F(T,terms,f5,f6,native,B.legacyWingCBlock,3,[bay]);close(q.nativeSlab,.98);assert.equal(q.nativeRoute,0);
 close(door.south-door.north,1.3);close(door.height,2.2);
 const roomSolids=gather(g,o=>['jamb','header','room-wall','obstruction'].includes(o.userData.guestEntryRole));
 const ray=(y,z,objects=roomSolids)=>new T.Raycaster(new T.Vector3(13.15,y,z),new T.Vector3(1,0,0),0,1.05).intersectObjects(objects,false)[0]?.object.userData.guestEntryRole;
 for(const z of [1.46,1.50,2.10,2.70,2.74])for(const rise of [.08,1.1,2.19])assert.equal(ray(24.5+rise,z),undefined);
 assert.equal(ray(25.55,1.40),'jamb');assert.equal(ray(25.55,2.8),'jamb');
 assert.equal(ray(26.73,2.1),'header','actual lintel bounds opening');
 const blocker=new T.Mesh(new T.BoxGeometry(.18,2.1,1.29));blocker.position.set(13.65,25.55,2.1);
 blocker.userData.guestEntryRole='obstruction';g.add(blocker);root.updateMatrixWorld(true);
 assert(!clear(),'closing opening with real mesh must fail');assert.equal(ray(25.55,2.1,[...roomSolids,blocker]),'obstruction');
});

test('actual bed and sliding wardrobe preserve the complete guest entry, supported internal aisle and turning square',()=>{
 assert.equal(B.buildGuestFit6F.toString(),buildGuestFit6F.toString());
 const spec=B.elevatorCore,native=B.buildElevatorCore(T,spec,B.section5F,B.levels,B.legacyWingCBlock,helpers);
 const receiving=B.buildReceiving6F(T,spec,B.section5F,B.bathStudy5F,native,buildLower()),{root,bay}=receiving;
 const guest=B.buildGuestEntry6F(T,spec,receiving),{group,bed,wardrobe}=B.buildGuestFit6F(T,guest);
 root.updateMatrixWorld(true);const y=guest.userData.datum,{aisle,turn,wardrobeAccess}=group.userData;
 const axes=([u,v,a,b],lo=y,hi=y+2.15)=>new T.Box3(new T.Vector3(u,lo,a),new T.Vector3(v,hi,b));
 const core=native.children.find(o=>o.userData.floor==='6F');
 const coreSlabs=gather(core,o=>o.userData.core==='slab'), baySlabs=gather(bay,o=>o.userData.receivingRole==='slab');
 const supports=[...coreSlabs,...baySlabs];
 const dims=b=>b.getSize(new T.Vector3());
 const actualBed=BBox(bed),actualWardrobe=BBox(wardrobe),shell=guest.userData.room;
 close(dims(actualBed).x,1.73);close(dims(actualBed).z,2.09);
 assert(gather(bed,m=>m.userData.guestFitRole==='solid').some(m=>
  Math.abs(dims(BBox(m)).x-1.60)<1e-6&&Math.abs(dims(BBox(m)).z-2.00)<1e-6),'physical 1.60 × 2.00 mattress');
 close(dims(actualWardrobe).x,.61);close(dims(actualWardrobe).z,1.55);close(dims(actualWardrobe).y,2.12);
 close(turn[1]-turn[0],1.20);close(turn[3]-turn[2],1.20);close(aisle[1]-aisle[0],1.00);close(aisle[3]-aisle[2],2.72);
 assert(aisle[0]-shell.west>.07&&actualBed.min.x-aisle[1]>.035);
 assert(wardrobeAccess[1]<actualWardrobe.min.x&&wardrobeAccess[3]>wardrobeAccess[2]);
 const walls=gather(root,o=>['jamb','header','room-wall'].includes(o.userData.guestEntryRole)||
  ['jamb','header','vestibule-return','rear-wall','shaft-edge'].includes(o.userData.core)||o.userData.receivingRole==='edge-guard');
 const furniture=gather(group,o=>o.userData.guestFitRole==='solid');
 assert.equal(furniture.length,11,'all solid components are included in the sweeps');
 for(const o of furniture){
  const v=BBox(o);assert(v.min.x>shell.west&&v.max.x<shell.east&&v.min.z>shell.north&&v.max.z<shell.south);
  assert(!walls.map(BBox).some(w=>overlap(v,w)));
 }
 assert(!overlap(actualBed,actualWardrobe));
 const clear=(r)=>[...walls,...furniture].every(mesh=>!overlap(BBox(mesh),axes(r,y+.02,y+2.15)));
 const zones=[...guest.userData.sweep,aisle,turn,wardrobeAccess];
 assert(zones.every(clear));
 const doorway=axes(guest.userData.sweep[1]);assert(overlap(doorway,axes(turn)));assert(overlap(axes(turn),axes(aisle)));
 assert(overlap(doorway,axes(wardrobeAccess)));
 // A real same-level box slab covers the whole interior of each rectangle.
 // In addition, distributed downward rays check true Three.js intersections.
 const deck=BBox(baySlabs[0]);for(const r of [aisle,turn,wardrobeAccess]){
  const rBox=axes(r);assert(deck.min.x<rBox.min.x&&rBox.max.x<deck.max.x&&deck.min.z<rBox.min.z&&rBox.max.z<deck.max.z);
  close(deck.max.y,y);
 }
 for(const [u,v,a,b] of zones)
  for(let i=0;i<=20;i++)for(let j=0;j<=20;j++)close(hit(supports,u+(v-u)*i/20,a+(b-a)*j/20),y);
 for(const v of [actualBed,actualWardrobe])
  for(const x of [v.min.x,v.max.x])for(const z of [v.min.z,v.max.z])close(hit(supports,x,z),y);
 assert.equal(hit(coreSlabs,14.1,2.1),undefined,'no false support from the missing bay');
 const q=B.checkChase6F(T,terms,f5,f6,native,B.legacyWingCBlock,3,[bay]);
 close(q.nativeSlab,.98);assert.equal(q.nativeRoute,0);
 for(const shaft of spec.shafts)assert.equal(hit(supports,shaft.center,shaft.front-.3),undefined);
 const service=root.userData.sweep.map(r=>axes(r)),chase=axes([terms.west,terms.east,terms.north,terms.south]);
 for(const r of [aisle,turn,wardrobeAccess])assert(!service.some(v=>overlap(v,axes(r)))&&!overlap(chase,axes(r)));
 for(const solid of furniture){const b=BBox(solid);assert(!service.some(v=>overlap(v,b))&&!overlap(chase,b));}
 bed.position.x=-.12;root.updateMatrixWorld(true);assert(!clear(aisle),'shifted bed must obstruct actual aisle');assert(clear(turn));
 bed.position.x=0;wardrobe.position.x=-1;root.updateMatrixWorld(true);
 assert(!clear(turn)&&!clear(guest.userData.sweep[1]),'shifted wardrobe must obstruct turn and real threshold');
});
