// Independent bounded C-02 walk. The input is the exact rendered C-02
// scene; painted/drawn footprint meshes cannot support or block the player.
export function makeWalkC02(T,trial,s,config){
 const room=s.rooms.find(r=>r.id==='5F-C-02'), y=s.base;
 const {radius,height,maxStep}=config, start={x:s.landing.door,z:room?.door};
 if(trial.userData.room!==room?.id||y!==20||radius!==.26||start.z!==12.25||maxStep<=0||maxStep>.08)
  throw Error('Unexpected C-02 walk anchors');
 const floors=[], blockers=[];
 const zones=[[start.x-.65,s.roomWest+.09,start.z-.90,start.z+.90],
    [s.roomWest,s.roomEast,room.z0+s.partition/2,room.z1-s.partition/2]];
 const wall=new Set(['room partition','door header','room separation','furnishing','east-shell','landing wall','north vestibule jamb','north vestibule header','south vestibule header']);
 const bath=new Set(['wall','jamb','lintel','sealed reserve','vanity','vanity top','toilet base','toilet cistern']);
 const core=new Set(['jamb','header','vestibule-return','rear-wall','shaft-edge','shaft-side-rail']);
 const eps=1e-6;
 trial.updateWorldMatrix(true,true);
 trial.traverse(o=>{
  if(!o.isMesh)return;
  const data=o.userData,deck=data.pilot==='slab'||data.core==='slab';
  if(!deck&&!wall.has(data.pilot)&&!bath.has(data.bathC02)&&!core.has(data.core)&&data.roomFitC02!=='solid')return;
  const {min,max}=new T.Box3().setFromObject(o,true);
  const rect=[min.x,max.x,min.z,max.z];
  if(deck){
   const e=o.matrixWorld.elements;
   // Bounding rectangles are exact only for authored axis-aligned box slabs.
   if(o.geometry.type==='BoxGeometry'&&[1,2,4,6,8,9].every(i=>Math.abs(e[i])<eps)&&Math.abs(max.y-y)<1e-5&&min.y<y-eps)floors.push(rect);
  }else if(max.y>y+eps&&min.y<y+height+.18)blockers.push(rect);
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
 return {spawn:start,allowed,step};
}
