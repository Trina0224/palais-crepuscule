// A guest experience in the isolated native 1F specimen, not a connection
// to the legacy mass, a shaft, another floor or the retail lobby.
export const reception1FSpec={
 datum:0,radius:.26,eye:1.64,head:2.10,maxStep:.055,
 spawn:{x:-25,z:-10.32},
 floor:[-29.40,-23.20,-12.20,-.80],
 arrival:[-25.60,-24.40,-11.25,-2.30],
 reception:[-28.15,-24.40,-10.92,-9.72],
 waiting:[-28.05,-24.40,-3.50,-2.30],
 turn:[-28.05,-26.85,-3.50,-2.30],
 desk:[-28.30,-26.50,-11.60,-10.92],
 bench:[-28.25,-26.55,-4.25,-3.70],
 barrier:[-29.40,-23.20,-1.00,-.80],
};

export function addPalaceReception1F(T,g,s){
 const stone=new T.MeshStandardMaterial({color:0xd9cbbb,roughness:.53});
 const walnut=new T.MeshStandardMaterial({color:0x6f5844,roughness:.66});
 const gold=new T.MeshStandardMaterial({color:0xa28b72,metalness:0,roughness:.55});
 const fabric=new T.MeshStandardMaterial({color:0x536d64,roughness:.87});
 const guide=new T.MeshBasicMaterial({color:0xa9845d,transparent:true,opacity:.86,depthWrite:false,toneMapped:false});
 const add=(role,[a,b,c,d],lo,hi,material)=>{
  const o=new T.Mesh(new T.BoxGeometry(b-a,hi-lo,d-c),material);
  o.position.set((a+b)/2,(lo+hi)/2,(c+d)/2);
  o.name=role;o.userData.palace1F=role;g.add(o);return o;
 };
 const [x,X,z,Z]=s.desk;
 add('concierge desk',[x+.03,X-.03,z+.035,Z-.035],0,1.04,walnut);
 add('desk top',s.desk,1.04,1.12,stone);
 add('desk timber rail',[x+.07,X-.07,Z-.035,Z-.015],.83,.875,gold);
 const [a,b,c,d]=s.bench;
 for(const p of [a+.12,b-.25])add('bench foot',[p,p+.13,c+.08,d-.08],0,.37,walnut);
 add('waiting bench',s.bench,.37,.49,fabric);
 add('bench back',[a+.04,b-.04,c,c+.14],.49,.87,fabric);
 // Affixed double-sided plaques, within the corresponding fixture footprint.
 const plaque=(word,box,y)=>{
  const sign=add('wayfinding sign',box,y,y+.27,walnut);
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  ctx.fillStyle='#43382e';ctx.fillRect(0,0,512,128);
  ctx.strokeStyle='#c1ad90';ctx.lineWidth=5;ctx.strokeRect(6,6,500,116);
  ctx.font='bold 42px system-ui, sans-serif';ctx.fillStyle='#fff3d9';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(word,256,66,470);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const printed=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  sign.material=[walnut,walnut,walnut,walnut,printed,printed];
 };
 plaque('接待 RECEPTION',[x+.32,X-.32,z+.18,z+.24],1.12);
 plaque('等候 WAITING',[a+.29,b-.29,c+.03,c+.10],.87);
 add('route paint',[s.reception[0],s.arrival[0],s.reception[2],s.reception[3]],.009,.013,guide);
 // A directional line at the corner stays visible in walking mode, as do
 // the plaques. Keep it physically non-supporting and outside the turn fill.
 add('route paint',[-25.11,-24.89,-10.79,-3.34],.016,.020,guide);
 g.userData.reception=true;
 return g;
}

export function makePalaceReceptionWalk1F(T,g,s){
 const e=1e-5;
 const exterior=!!s.apron;
 if((exterior?g.userData.standalone||!g.userData.exteriorConnection:!g.userData.standalone||g.userData.exteriorConnection)||!g.userData.reception||s.datum!==0||s.radius!==.26||s.maxStep<=0||s.maxStep>.08)throw Error('Unexpected 1F reception anchors');
 const include=(r,a)=>r[0]<=a[0]+e&&r[1]>=a[1]-e&&r[2]<=a[2]+e&&r[3]>=a[3]-e;
 const overlap=(a,b)=>Math.min(a[1],b[1])-Math.max(a[0],b[0])>e&&Math.min(a[3],b[3])-Math.max(a[2],b[2])>e;
 const exact=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<e);
 const floors=[],colliders=[],barriers=[];
 g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert();
 g.traverse(o=>{
  if(!o.isMesh)return;
  const role=o.userData.palace1F;
  if(role==='route paint'||role==='turn paint')return;
  const rel=inv.clone().multiply(o.matrixWorld);
  if(o.geometry.type!=='BoxGeometry'||[1,2,4,6,8,9].some(i=>Math.abs(rel.elements[i])>e))
   throw Error('1F reception requires registered local box geometry');
  o.geometry.computeBoundingBox();const {min,max}=o.geometry.boundingBox.clone().applyMatrix4(rel);
  const r=[min.x,max.x,min.z,max.z];
  if(role==='physical slab'||role==='exterior approach slab'){if(Math.abs(max.y-s.datum)>e||min.y>=s.datum-e)throw Error('1F reception slab datum');floors.push(r);}
  else if(max.y>s.datum+e&&min.y<s.datum+s.head-e)colliders.push({role,r});
  if(role==='closed waiting edge'&&Math.abs(min.y-s.datum)<e&&max.y>=s.datum+1.10-e&&exact(r,s.barrier))barriers.push(r);
 });
 const route=[s.arrival,s.reception,s.waiting];
 const cover=(parts,t)=>{
  const div=(lo,hi,k)=>[lo,...parts.flatMap(r=>[r[k],r[k+1]]).filter(v=>lo+e<v&&v<hi-e).sort((a,b)=>a-b),hi];
  const xs=div(t[0],t[1],0),zs=div(t[2],t[3],2);
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++)
   if(!parts.some(r=>include(r,[xs[i-1],xs[i],zs[j-1],zs[j]])))return false;
  return true;
 };
 if(floors.length!==(exterior?2:1)||!floors.some(r=>exact(r,s.floor))||
    (exterior&&(!floors.some(r=>exact(r,s.apron))||overlap(...floors)))||barriers.length!==1||s.barrier[2]-s.turn[3]<(exterior?.60:1.20)-e||
    !include(s.waiting,s.turn)||s.turn[1]-s.turn[0]<1.20-e||s.turn[3]-s.turn[2]<1.20-e||
    !overlap(s.arrival,s.reception)||!overlap(s.arrival,s.waiting)||
    !colliders.some(q=>q.role==='concierge desk')||!colliders.some(q=>q.role==='desk top'&&exact(q.r,s.desk))||
    !colliders.some(q=>q.role==='waiting bench'&&exact(q.r,s.bench))||
    route.some(r=>r[1]-r[0]<1.20-e||r[3]-r[2]<1.20-e||!cover(floors,r)||colliders.some(q=>overlap(q.r,r))))
  throw Error('1F reception route lacks continuous 1.20m support, clearance, fixtures or edge protection');
 const allowed=(x,z)=>{
  if(!Number.isFinite(x)||!Number.isFinite(z))return false;
  const t=[x-s.radius,x+s.radius,z-s.radius,z+s.radius];
  // Exact union coverage: adjacent route polygons are not extra slab and
  // cannot accidentally admit an unsupported diagonal at an inside corner.
  return cover(route,t)&&cover(floors,t)&&!colliders.some(q=>overlap(q.r,t));
 };
 if(!allowed(s.spawn.x,s.spawn.z))throw Error('1F arrival has no supported spawn');
 const step=(p,dx,dz)=>{
  if(!allowed(p.x,p.z))return {...s.spawn};
  const len=Math.hypot(dx,dz);if(!Number.isFinite(len)||!len)return {...p};
  const count=Math.ceil(Math.min(len,3)/s.maxStep),ratio=Math.min(1,3/len)/count;
  dx*=ratio;dz*=ratio;let {x,z}=p;
  for(let i=0;i<count;i++){
   if(allowed(x+dx,z+dz)){x+=dx;z+=dz;}
   else{if(allowed(x+dx,z))x+=dx;if(allowed(x,z+dz))z+=dz;}
  }
  return {x,z};
 };
 return {spawn:{...s.spawn},allowed,step,radius:s.radius};
}
