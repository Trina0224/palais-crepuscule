// Independent bounded C-02 walk. The input is the exact rendered C-02
// scene; painted/drawn footprint meshes cannot support or block the player.
export function makeWalkC02(T,trial,s,config,lobby=null,shared=false){
 const room=s.rooms.find(r=>r.id==='5F-C-02'), y=s.base;
 const {radius,height,maxStep}=config, x0=s.landing.door, start={x:x0,z:lobby?.hallTurn??room?.door};
 if((shared?!lobby||!trial.userData.sharedRooms?.includes(room?.id):trial.userData.room!==room?.id)||y!==20||radius!==.26||room.door!==12.25||maxStep<=0||maxStep>.08)
  throw Error('Unexpected C-02 walk anchors');
 const floors=[], blockers=[], parties=[];
 // The lobby mode must stop inside the doorway lane even if W is held
 // all the way to the far boundary. Its return edge matches the same
 // corridor, so a long press toward the west cannot strand the avatar.
 const zones=[[x0-(lobby ? .60 : .65),s.roomWest+.09,room.door-.90,room.door+(lobby ? .60 : .90)],
    [s.roomWest,s.roomEast,room.z0+s.partition/2,room.z1-s.partition/2]];
 const sharedSweep=shared?[
  [x0-.60,17.82,room.door-.60,room.door+.60],
  [16.62,17.82,room.door-.60,15.50],
  [14.76,17.82,14.30,15.50],
  [14.76,15.96,14.30,18.91],
 ]:null;
 if(sharedSweep)zones.splice(0,zones.length,...sharedSweep);
 const approach=lobby?[x0-.60,x0+.60,lobby.hallTurn-.45,room.door+.60]:null;
 if(approach){
  if(lobby.guestAxis!==x0||lobby.hallTurn!==-7.45||lobby.routeWidth!==1.2||
      !Array.isArray(lobby.shafts)||lobby.shafts.length!==2||
      lobby.shafts.some(o=>!Number.isFinite(o.front)||approach[2]-o.front<1.8))
   throw Error('C-02 lobby entry and shaft separation changed');
  zones.push(approach);
 }
 const wall=new Set(['room partition','door header','room separation','furnishing','east-shell','landing wall','north vestibule jamb','north vestibule header','south vestibule header']);
 const bath=new Set(['wall','jamb','lintel','sealed reserve','vanity','vanity top','toilet base','toilet cistern']);
 const core=new Set(['jamb','header','vestibule-return','rear-wall','shaft-edge','shaft-side-rail']);
 const eps=1e-6;
 trial.updateWorldMatrix(true,true);
 trial.traverse(o=>{
  if(!o.isMesh)return;
  const data=o.userData,deck=data.pilot==='slab'||data.core==='slab';
  const marking=['route','route-joint','room-interface','sill','room to bath guide','turn envelope','bath floor finish','shower finish','use area','guest route','finish'];
  const label=data.core??data.pilot??data.bathC02??data.bathRole??data.bathFitC01??data.roomFitC02;
  if(shared?(marking.includes(label)||label?.endsWith(' floor')||data.roomFitC02==='guide'):
     !deck&&!wall.has(data.pilot)&&!bath.has(data.bathC02)&&!core.has(data.core)&&data.roomFitC02!=='solid')return;
  const {min,max}=new T.Box3().setFromObject(o,true);
  const rect=[min.x,max.x,min.z,max.z];
  if(data.pilot==='room separation')parties.push(rect);
  if(deck){
   const e=o.matrixWorld.elements;
   // Bounding rectangles are exact only for authored axis-aligned box slabs.
   if(o.geometry.type==='BoxGeometry'&&[1,2,4,6,8,9].every(i=>Math.abs(e[i])<eps)&&Math.abs(max.y-y)<1e-5&&min.y<y-eps)floors.push(rect);
  }else if(max.y>y+eps&&min.y<y+(shared?2.10:height+.18))blockers.push(rect);
 });
 const covers=(parts,l,r,n,b)=>{
  const near=parts.filter(([x,X,z,Z])=>x<r&&X>l&&z<b&&Z>n);
  if(near.some(([x,X,z,Z])=>x<=l+eps&&X>=r-eps&&z<=n+eps&&Z>=b-eps))return true;
  const div=(a,b,i)=>[a,...near.flatMap(v=>[v[i],v[i+1]]).filter(x=>a+eps<x&&x<b-eps).sort((u,v)=>u-v),b];
  const xs=div(l,r,0),zs=div(n,b,2);
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
   const x=(xs[i]+xs[i-1])/2,z=(zs[j]+zs[j-1])/2;
   if(!near.some(([l,r,n,b])=>l-eps<=x&&x<=r+eps&&n-eps<=z&&z<=b+eps))return false;
  }
  return true;
 };
 if(approach){
  const positive=(a,b)=>Math.min(a[1],b[1])-Math.max(a[0],b[0])>1e-5&&Math.min(a[3],b[3])-Math.max(a[2],b[2])>1e-5;
  if(floors.some((a,i)=>floors.slice(i+1).some(b=>positive(a,b))))throw Error('C-02 lobby must use one disjoint slab union, not duplicate/overlaid floors');
  if(lobby.shafts.some(o=>floors.some(a=>positive(a,[o.west,o.east,o.north,o.front]))))throw Error('C-02 lobby shaft protection lost');
  const z=room.z0;
  if(parties.filter(([a,b,n,S])=>a<=s.roomWest+s.partition/2+1e-5&&b>=s.roomEast-1e-5&&n<z&&z<S).length!==1)
   throw Error('C-02 common party wall must remain one physical mesh');
  if([approach,...(sharedSweep??[])].some(r=>!covers(floors,...r)||blockers.some(o=>positive(o,r))))
   throw Error('C-02 lobby 1.20m approach lacks full support or clearance');
 }
 const allowed=(x,z)=>{
  if(!Number.isFinite(x)||!Number.isFinite(z))return false;
  const l=x-radius,r=x+radius,n=z-radius,b=z+radius;
  return covers(zones,l,r,n,b)&&covers(floors,l,r,n,b)&&!blockers.some(([a,A,c,C])=>a<r&&A>l&&c<b&&C>n);
 };
 if(!blockers.length||!allowed(start.x,start.z))throw Error('C-02 walk start must have real slab support and wall geometry');
 const step=(p,dx,dz)=>{
  if(!allowed(p.x,p.z))return {...start};
  const len=Math.hypot(dx,dz);
  if(!Number.isFinite(len)||!len)return {...p};
  const steps=Math.ceil(Math.min(len,3)/maxStep), factor=Math.min(1,3/len)/steps;
  let {x,z}=p;dx*=factor;dz*=factor;
  for(let i=0;i<steps;i++){
   if(allowed(x+dx,z+dz)){x+=dx;z+=dz;}
   else{
    if(allowed(x+dx,z))x+=dx;
    if(allowed(x,z+dz))z+=dz;
   }
  }
  return {x,z};
 };
 return {spawn:start,allowed,step,...(sharedSweep?{supportSweep:[approach,...sharedSweep]}:{})};
}
