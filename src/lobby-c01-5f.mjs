/** Independent lobby-to-entrance walk inside the existing C-01 specimen. */
export function makeLobbyC01(T,stage,s,core,config,bath=null,fit=null,shared=false){
 const room=s.rooms.find(r=>r.id==='5F-C-01'),next=s.rooms.find(r=>r.id==='5F-C-02');
 const y=s.base,{radius,maxStep}=config,x=core.guestAxis,z=room?.door,h=s.partition/2;
 const spawn={x,z:core.hallTurn},eps=1e-5;
 if((shared?!stage.userData.sharedRooms?.includes(room?.id):stage.userData.room!==room?.id)||!next||y!==20||x!==s.landing.door||
    s.routeWidth!==1.20||s.doorWidth!==1.60||s.doorHeight!==2.20||
    radius!==.26||!(maxStep>0&&maxStep<=.08)||core.shafts.length!==2)
  throw Error('C-01 lobby anchors changed');
 // A real square body must fit in both rectangles past the elbow. Stop
 // forward inside the doorway band, and reverse at the same western edge.
 const route=[[x-.60,x+.60,spawn.z-.45,z+.60],[x-.60,s.roomWest+3.25,z-.60,z+.60]];
 if(bath){
  const bx=bath.turnX,bz=bath.doorZ,w=bath.routeWidth/2;
  if(bath.roomId!==room.id||w!==.50||bath.doorWidth!==1.20||bath.doorHeight!==2.15||bx-w<=bath.east||bath.endX-w<=s.roomWest+h)
   throw Error('C-01 bathing route anchors changed');
  route[1][1]=bx+w;
  route.push([bx-w,bx+w,z-.60,bz+w],[bath.endX-0.87,bx+w,bz-w,bz+w]);
 }
 if(fit){
  if(!bath||!Array.isArray(fit.aisles)||fit.aisles.length!==2)throw Error('C-01 fixture routes not registered');
  route.push(...fit.aisles);
 }
 const floors=[],physical=[],party=[],front=[],bathParts=[],fixtureParts=[];
 const decorations=new Set(['route','route-joint','room-interface','sill','bath floor finish','room to bath guide','turn envelope','shower finish']);
 stage.updateWorldMatrix(true,true);
 stage.traverse(o=>{
  if(!o.isMesh)return;
  const d=o.userData;
  // On the combined stage ignore other-room guides/finishes, not its solids.
  if(shared&&(d.roomFitC02==='guide'||['guest route','use area','finish','shower finish'].includes(d.bathC02)))return;
  const role=d.core??d.pilot??d.bathRole??d.bathFitC01??d.bathC02??d.roomFitC02;
  const {min,max}=new T.Box3().setFromObject(o,true),r=[min.x,max.x,min.z,max.z];
  if(o.userData.bathFitC01)fixtureParts.push({role,min,max});
  if(role==='slab'){
   const e=o.matrixWorld.elements;
   if(o.geometry.type==='BoxGeometry'&&[1,2,4,6,8,9].every(i=>Math.abs(e[i])<eps)&&
      Math.abs(max.y-y)<eps&&min.y<y-eps)floors.push(r);
   return;
  }
  if(o.userData.bathRole)bathParts.push({role,min,max});
  if(role==='room separation'&&min.z<next.z0&&max.z>next.z0)party.push(r);
  if((role==='door header'||role==='room partition')&&Math.abs(min.x-(s.roomWest-h))<eps&&
     Math.abs(max.x-(s.roomWest+h))<eps)front.push({role,min,max});
  if(!decorations.has(role)&&!role?.endsWith(' floor')&&max.y>y+eps&&min.y<y+2.10-eps)
   physical.push(r);
 });
 const near=(u,v)=>Math.abs(u-v)<eps;
 const at=(part,a,b)=>near(part.min.z,a)&&near(part.max.z,b);
 const frame=front.filter(p=>p.role==='door header'&&at(p,z-.8,z+.8)&&near(p.min.y,y+2.2)&&p.max.y>p.min.y);
 const side=(a,b)=>front.filter(p=>p.role==='room partition'&&at(p,a,b)&&near(p.min.y,y)&&p.max.y>=y+2.2);
 if(frame.length!==1||side(room.z0,z-.8).length!==1||side(z+.8,room.z1).length!==1)
  throw Error('C-01 guest doorway and jambs changed');
 if(bath){
  const lo=bath.doorZ-bath.doorWidth/2,hi=bath.doorZ+bath.doorWidth/2;
  const box=(role,a,b,c,d,e,f)=>bathParts.filter(p=>p.role===role&&near(p.min.x,a)&&near(p.max.x,b)&&near(p.min.y,c)&&near(p.max.y,d)&&near(p.min.z,e)&&near(p.max.z,f)).length===1;
  const west=bath.east-bath.wall,top=y+bath.height,south=room.z1-h;
  if(!box('bath north jamb',west,bath.east,y,top,bath.north+bath.wall,lo)||
     !box('bath south jamb',west,bath.east,y,top,hi,south)||
     !box('bath door head',west,bath.east,y+bath.doorHeight,top,lo,hi))
   throw Error('C-01 bathroom jamb or head changed');
  const q=bath.chase;
  if(!box('closed chase reservation',q.west,q.east,y+.024,top,q.north,q.south))
   throw Error('C-01 sealed chase changed');
 }
 const overlap=(a,b,t=eps)=>Math.min(a[1],b[1])-Math.max(a[0],b[0])>t&&Math.min(a[3],b[3])-Math.max(a[2],b[2])>t;
 if(floors.length!==9||floors.some((a,i)=>floors.slice(i+1).some(b=>overlap(a,b))))throw Error('C-01 needs the original disjoint native slab union');
 if(party.length!==1||party[0][0]>s.roomWest+h+eps||party[0][1]<s.roomEast-eps)
  throw Error('C-01 shared room wall changed');
 if(core.shafts.some(q=>route[0][2]-q.front<1.8||floors.some(f=>overlap(f,[q.west,q.east,q.north,q.front]))))
  throw Error('C-01 shaft protection lost');
 function covers(parts,r){
  const cells=parts.filter(p=>overlap(p,r,0));
  const edges=i=>[r[i],...cells.flatMap(p=>[p[i],p[i+1]]).filter(v=>r[i]+eps<v&&v<r[i+1]-eps).sort((a,b)=>a-b),r[i+1]];
  const a=edges(0),b=edges(2);
  for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++){
   const X=(a[i]+a[i-1])/2,Z=(b[j]+b[j-1])/2;
   if(!cells.some(p=>p[0]-eps<=X&&X<=p[1]+eps&&p[2]-eps<=Z&&Z<=p[3]+eps))return false;
  }
  return true;
 }
 if(route.some(r=>!covers(floors,r)||physical.some(p=>overlap(p,r))))
  throw Error(bath?'C-01 bath needs full native support and clearance':'C-01 needs full 1.20m native support and clearance');
 if(fit){
  const separated=(p,q)=>p.every((v,k)=>Math.abs(v-q[k])<eps);
  const checkBox=(role,expected)=>fixtureParts.filter(p=>p.role===role&&separated([p.min.x,p.max.x,p.min.z,p.max.z],expected)).length===1;
  if(!checkBox('vanity counter',fit.vanity)||!fixtureParts.some(p=>p.role==='WC bowl')||
     !checkBox('shower finish',fit.shower)||
     ['shower left glass','shower right glass','shower back glass'].some(role=>fixtureParts.filter(p=>p.role===role).length!==1))
   throw Error('C-01 fixture geometry incomplete');
 }
 const allowed=(x,z)=>{
  if(!Number.isFinite(x)||!Number.isFinite(z))return false;
  const r=[x-radius,x+radius,z-radius,z+radius];
  return covers(route,r)&&covers(floors,r)&&!physical.some(p=>overlap(p,r,0));
 };
 if(!allowed(spawn.x,spawn.z))throw Error('C-01 lobby spawn obstructed');
 function step(p,dx,dz){
  if(!allowed(p.x,p.z))return {...spawn};
  const len=Math.hypot(dx,dz);
  if(!len||!Number.isFinite(len))return {...p};
  const n=Math.ceil(Math.min(len,3)/maxStep),scale=Math.min(1,3/len)/n;
  let {x,z}=p;dx*=scale;dz*=scale;
  for(let i=0;i<n;i++){
   if(allowed(x+dx,z+dz)){x+=dx;z+=dz;}
   else{if(allowed(x+dx,z))x+=dx;if(allowed(x,z+dz))z+=dz;}
  }
  return {x,z};
 }
 return {spawn,allowed,step,supportSweep:route};
}
