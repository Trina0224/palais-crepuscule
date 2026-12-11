import {buildBathStudy5F} from './bath-study-5f.mjs';
import {buildBathC02} from './bath-c02-5f.mjs';
import {buildBathFitC01} from './bath-fit-c01-5f.mjs';
import {buildRoomFitC02} from './room-fit-c02-5f.mjs';
import {makeLobbyC01} from './lobby-c01-5f.mjs';
import {makeWalkC02} from './walk-c02-5f.mjs';
// Both fitted room assemblies share one exact physical lobby, slab and party wall.
export function buildSharedGuest5F(T,s,base,c01bath,c01fit){
 const g=new T.Group();g.name='5F shared lobby and two furnished guest rooms';g.visible=false;
 const a=buildBathStudy5F(T,s,c01bath,null),b=buildBathC02(T,s,null);
 buildBathFitC01(T,s,a,c01fit);buildRoomFitC02(T,s,b,base);
 base.traverse(o=>{if(o.userData.pilot==='route'||['route','route-joint'].includes(o.userData.core))o.visible=false;});
 base.visible=a.visible=b.visible=true;g.add(base,a,b);
 g.userData={room:'shared',sharedRooms:[a.userData.room,b.userData.room],base,a,b,operable:false};
 return g;
}
export function makeSharedGuest5F(T,stage,s,core,config,c01bath,c01fit){
 const {base,a,b}=stage.userData;
 if(stage.userData.room!=='shared'||stage.children.length!==3||[base,a,b].some(o=>o?.parent!==stage))
  throw Error('The shared rooms must sit on exactly one native assembly');
 const tiles=[];let loose=0;
 stage.traverse(o=>{if(o.isMesh&&(o.userData.core==='slab'||o.userData.pilot==='slab')){
  let p=o.parent;while(p&&p!==base)p=p.parent;if(p===base)tiles.push(o);else loose++;
 }});
 if(tiles.length!==9||loose)throw Error('Shared lobby requires exactly nine base slabs and no overlaid floor');
 const r2=s.rooms.find(r=>r.id==='5F-C-02'),bath2=b.userData;
 const bounds=(role)=>b.children.filter(o=>o.isMesh&&o.userData.bathC02===role).map(o=>new T.Box3().setFromObject(o,true));
 stage.updateWorldMatrix(true,true);
 const [west,east,north,south]=bath2.reserve,exact=(a,b)=>Math.abs(a-b)<1e-5;
 const reserve=bounds('sealed reserve');
 const roomWall=(role)=>{const q=[];base.traverse(o=>{if(o.isMesh&&o.userData.pilot===role)q.push(new T.Box3().setFromObject(o,true));});return q;};
 const guest=roomWall('door header').filter(o=>exact(o.min.x,s.roomWest-s.partition/2)&&exact(o.max.x,s.roomWest+s.partition/2)&&exact(o.min.z,r2.door-s.doorWidth/2)&&exact(o.max.z,r2.door+s.doorWidth/2)&&exact(o.min.y,s.base+s.doorHeight));
 const sides=roomWall('room partition').filter(o=>exact(o.min.x,s.roomWest-s.partition/2)&&exact(o.max.x,s.roomWest+s.partition/2)&&exact(o.min.y,s.base)&&o.max.y>s.base+s.doorHeight&&((exact(o.min.z,r2.z0)&&exact(o.max.z,r2.door-s.doorWidth/2))||(exact(o.max.z,r2.z1)&&exact(o.min.z,r2.door+s.doorWidth/2))));
 if(guest.length!==1||sides.length!==2)throw Error('Shared C-02 guest doorway changed');
 const jambs=bounds('jamb'),heads=bounds('lintel'),door=bath2.door;
 if(jambs.length!==2||!jambs.some(q=>exact(q.max.z,door.north))||!jambs.some(q=>exact(q.min.z,door.south))||
    heads.length!==1||!exact(heads[0].min.y,s.base+door.head)||!exact(heads[0].min.z,door.north)||!exact(heads[0].max.z,door.south))
  throw Error('Shared C-02 bathroom jambs/head changed');
 if(reserve.length!==1||![[reserve[0].min.x,west],[reserve[0].max.x,east],[reserve[0].min.z,north],[reserve[0].max.z,south]].every(([x,X])=>exact(x,X)))
  throw Error('Shared C-02 sealed reserve changed');
 const c1=makeLobbyC01(T,stage,s,core,config,c01bath,c01fit,true);
 const c2=makeWalkC02(T,stage,s,config,core,true);
 const routes={'C-01':c1,'C-02':c2};
 const canSwitch=(p)=>Number.isFinite(p?.z)&&p.z<=core.hallTurn+.25&&p.z>=core.hallTurn-.20&&
    c1.allowed(p.x,p.z)&&c2.allowed(p.x,p.z);
 if(c1.spawn.x!==c2.spawn.x||c1.spawn.z!==c2.spawn.z||!canSwitch(c1.spawn))
  throw Error('Shared lobby spawn and return disagree');
 return {routes,canSwitch};
}
