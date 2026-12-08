// Pure 2D locomotion for the bounded, native-scale connected slice.
export const walk5FConfig={radius:.26,height:1.62,speed:2.7,maxStep:.08};

export function makeWalk5F(T,trial,s,core,config){
 const {radius,height,maxStep}=config, a=s.landing,F=core.footprint;
 const zEntry=trial.userData.vestibuleEntry, zDoor=core.shafts[0].front;
 const areas=[
  [F.west,F.east,zDoor,zEntry],
  [a.x0,a.x1,zEntry,a.z1],
  [a.x0,s.roomWest,a.z1,s.rooms.at(-1).z1],
  ...s.rooms.map(r=>[s.roomWest,s.roomEast,r.z0,r.z1]),
 ];
 const solids=[], slabs=[];
 trial.updateWorldMatrix(true,true);
 trial.traverse(o=>{
  if(!o.isMesh)return;
  const role=o.userData.core??o.userData.pilot;
  if(!role)return;
  const {min,max}=new T.Box3().setFromObject(o,true);
  const rect=[min.x,max.x,min.z,max.z];
  if(role==='slab'&&Math.abs(max.y-s.base)<1e-5)slabs.push(rect);
  else if(!['route','route-joint','room-interface','sill'].includes(role)&&!role.endsWith(' floor')&&
          max.y>s.base+1e-5&&min.y<s.base+height+.18)solids.push(rect);
 });
 if(!solids.length||!slabs.length)throw Error('5F walking requires verified physical geometry');
 // Exact square-footprint coverage over a union of axis-aligned rectangles;
 // partition the overlap at every rectangle boundary, then cover every cell.
 const covers=(rects,l,r,n,b)=>{
  const near=rects.filter(([x,X,z,Z])=>x<r&&X>l&&z<b&&Z>n);
  if(near.some(([x,X,z,Z])=>x<=l&&X>=r&&z<=n&&Z>=b))return true;
  const eps=1e-6;
  const div=(lo,hi,index)=>[lo,...near.flatMap(v=>v.slice(index,index+2)).filter(x=>x>lo+eps&&x<hi-eps).sort((a,b)=>a-b),hi];
  const xs=div(l,r,0),zs=div(n,b,2);
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
   const x=(xs[i]+xs[i-1])/2,z=(zs[j]+zs[j-1])/2;
   if(!near.some(([l,r,n,b])=>l-eps<=x&&x<=r+eps&&n-eps<=z&&z<=b+eps))return false;
  }
  return true;
 };
 const allowed=(x,z)=>{
  if(!Number.isFinite(x)||!Number.isFinite(z))return false;
  const l=x-radius,r=x+radius,n=z-radius,b=z+radius;
  return !solids.some(([a,A,c,C])=>a<r&&A>l&&c<b&&C>n)&&covers(areas,l,r,n,b)&&covers(slabs,l,r,n,b);
 };
 const spawn={x:core.guestAxis,z:core.hallTurn};
 if(!allowed(spawn.x,spawn.z))throw Error('5F walk start is blocked');
 function step(p,dx,dz){
  if(!allowed(p.x,p.z))return {...spawn};
  if(!Number.isFinite(dx)||!Number.isFinite(dz))return {...p};
  const len=Math.hypot(dx,dz); if(!Number.isFinite(len))return {...p};
  const steps=Math.max(1,Math.ceil(Math.min(len,3)/maxStep)); const scale=len>3?3/len:1;
  let {x,z}=p; dx*=scale/steps;dz*=scale/steps;
  for(let i=0;i<steps;i++){
   if(allowed(x+dx,z+dz)){x+=dx;z+=dz;}
   else{
    if(allowed(x+dx,z))x+=dx;
    if(allowed(x,z+dz))z+=dz;
   }
  }
  return {x,z};
 }
 return {spawn,allowed,step};
}
