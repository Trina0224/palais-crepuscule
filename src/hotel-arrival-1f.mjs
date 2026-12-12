// Existing Building 1 rear façade; no movement or overwrite of the original
// block, wing transform, podium, planning model, or other façade bays.
export const hotelArrival1FSpec={
 floor:[-29.4,-23.2,-12.2,-5.35],apron:[-26.65,-23.35,-16.70,-12.20],
 opening:[-25.90,-23.50,-13.00,-12.20],head:3.85,roof:14.80,
 arrival:[-25.60,-24.40,-16.55,-6.10],reception:[-28.15,-24.40,-10.92,-8.25],
 waiting:[-28.05,-24.40,-7.30,-6.10],turn:[-28.05,-26.85,-7.30,-6.10],
 bench:[-28.25,-26.55,-6.08,-5.56],barrier:[-29.40,-23.20,-5.50,-5.35],
 spawn:{x:-25,z:-15.70},
};
export function buildHotelArrival1F(T,wing,original,facade,roots,s,base,rec,buildLobby,buildReception,makeWalk){
 const e=1e-4,win=facade?.children.find(o=>o.userData.hotelRearWindow),plinth=facade?.children.find(o=>o.userData.hotelRearPlinth);
 if(original.parent!==wing||!win||!plinth)throw Error('Missing original hotel backing, ground bay or plinth');
 wing.updateWorldMatrix(true,true);facade.updateWorldMatrix(true,true);
 const inv=wing.matrixWorld.clone().invert();
 const bounds=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));};
 const exact=(p,q)=>p.length===q.length&&p.every((v,i)=>Math.abs(v-q[i])<e);
 const originalBox=bounds(original);
 if(!exact([...originalBox.min.toArray(),...originalBox.max.toArray()],[-38,0,-13,0,15,0]))throw Error('Native hotel backing bounds drifted');
 const [u,v,entry,inner]=s.opening,[a,b,c,d]=s.floor;
 const meshes=[];win.traverse(o=>{if(o.isMesh)meshes.push(o);});
 if(!meshes.length||meshes.some(o=>{const k=bounds(o);return k.min.x<u-e||k.max.x>v+e||k.min.y<0||k.max.y>s.head+e;}))
  throw Error('New portal would remove a neighboring façade piece');
 const oldPlinth=bounds(plinth);
 if(!exact([...oldPlinth.min.toArray(),...oldPlinth.max.toArray()],[-38,.03,-13.38,0,.21,-12.86]))throw Error('Rear plinth bounds drifted');
 // Separate courtyard/podium must remain physically outside this cavity.
 const podium=roots.find(o=>o.userData.hotelPodium);
 const body=podium?.children[0];
 if(body?.geometry.type!=='CylinderGeometry'||body.geometry.parameters.radiusTop!==15.2)throw Error('Native round building datum drift');
 const center=wing.worldToLocal(body.getWorldPosition(new T.Vector3()));
 const dist=([l,r,n,m])=>Math.hypot(Math.max(l-center.x,center.x-r,0),Math.max(n-center.z,center.z-m,0));
 if(Math.min(dist(s.floor),dist(s.apron))<15.75)throw Error('Retain physical separation from the round retail lobby');
 const lobby={...base,floor:s.floor,height:s.roof,routes:[[s.arrival[0],s.arrival[1],-11.25,s.arrival[3]],s.waiting],turn:s.turn,barrier:{z0:s.barrier[2],z1:s.barrier[3],head:1.10},pierZ:[-10,-6.55]};
 const root=buildLobby(T,wing,lobby);root.position.set(0,0,0);root.rotation.set(0,0,0);
 root.name='Building 1 native hotel entrance and reception';
 root.getObjectByName('arrival cut edge').removeFromParent();root.userData.standalone=false;root.userData.exteriorConnection=true;
 const profile={...rec,...s,head:rec.head};
 buildReception(T,root,profile);
 const limestone=new T.MeshStandardMaterial({color:0xd7cbb8,roughness:.81});
 const quietWood=new T.MeshStandardMaterial({color:0x77624c,roughness:.76});
 const apron=new T.MeshStandardMaterial({color:0xa9a69a,roughness:.94});
 const add=(role,r,lo,hi,m,textureFrame=null)=>{
  const [x,X,z,Z]=r,geo=new T.BoxGeometry(X-x,hi-lo,Z-z);
  const pos=new T.Vector3((x+X)/2,(lo+hi)/2,(z+Z)/2);
  // Preserve the baseline stone UVs at every retained visible point; the
  // repair is a real local volume change, not a different facade texture.
  if(textureFrame){
   const [i,I,j,J,h,H]=textureFrame,pt=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;
   for(let k=0;k<pt.count;k++){
    const px=pt.getX(k)+pos.x,py=pt.getY(k)+pos.y,pz=pt.getZ(k)+pos.z;
    const U=(px-i)/(I-i),V=(py-h)/(H-h),D=(pz-j)/(J-j);
    uv.setXY(k,n.getX(k)>0?1-D:n.getX(k)<0?D:n.getZ(k)<0?1-U:U,n.getY(k)>0?1-D:n.getY(k)<0?D:V);
   }
  }
  const o=new T.Mesh(geo,m);o.position.copy(pos);o.name=role;o.userData.palace1F=role;root.add(o);return o;
 };
 const shellSpec=[
  ['hotel native backing',[-38,a,-13,0],0,15,0],['hotel native backing',[b,0,-13,0],0,15,1],
  ['hotel native backing',[a,b,d,0],0,15,5],['hotel native backing',[a,b,c,d],s.roof,15,3],
  ['hotel portal west jamb',[a,u,entry,inner],0,15,4],['hotel portal east jamb',[v,b,entry,inner],0,15,4],
  ['hotel portal header',[u,v,entry,inner],s.head,15,4],
 ];
 const shell=shellSpec.map(([name,box,min,max,insideFace])=>{
  const m=Array(6).fill(original.material);m[insideFace]=limestone;
  return add(name,box,min,max,m,[-38,0,-13,0,0,15]);
 });
 for(const [x,X] of [[-38,u],[v,0]])add('hotel exterior skirting',[x,X,-13.38,-12.86],.03,.21,plinth.material,[-38,0,-13.38,-12.86,.03,.21]);
 add('exterior approach slab',s.apron,-.13,0,apron);
 // Quiet timber nameplate above the existing stone bay; no false gateway.
 const sign=add('hotel approach sign',[-25.42,-23.98,-13.045,-13.005],s.head+.04,s.head+.29,quietWood);
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112;
  const cx=canvas.getContext('2d');cx.fillStyle='#6b5847';cx.fillRect(0,0,512,112);cx.fillStyle='#f0e9db';cx.font='bold 37px system-ui';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('飯店側門  HOTEL SIDE',256,56,492);
  const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace;
  sign.material=[quietWood,quietWood,quietWood,quietWood,quietWood,new T.MeshBasicMaterial({map:tx,toneMapped:false})];
 }
 // Survey every remaining rendered legacy mesh over the ground route. The
 // exact bounds of the native cylinder are checked above, so their box
 // corners cannot manufacture collisions with its separate footprint.
 const blocked=[],ranges=[s.arrival,s.reception,s.waiting];
 for(const r of roots){r.updateWorldMatrix(true,true);r.traverse(o=>{
  if(!o.isMesh||o===original||o===plinth||meshes.includes(o))return;
  const k=bounds(o);
  if(k.min.y>=2.10-e||k.max.y<=e)return;
  if(r===podium&&o===body)return;
  if(o.geometry.type==='TorusGeometry'){
   const {radius,tube}=o.geometry.parameters, ring=k.getCenter(new T.Vector3());
   if(ranges.every(([x,X,z,Z])=>Math.hypot(Math.max(x-ring.x,ring.x-X,0),Math.max(z-ring.z,ring.z-Z,0))>radius+tube+e))return;
  }
  if(ranges.some(([x,X,z,Z])=>Math.min(X,k.max.x)-Math.max(x,k.min.x)>e&&Math.min(Z,k.max.z)-Math.max(z,k.min.z)>e))
   blocked.push([o.name||o.geometry.type,k.min.toArray(),k.max.toArray()]);
 });}
 if(blocked.length)throw Error('Ground hotel envelope obstructed by legacy geometry: '+JSON.stringify(blocked.slice(0,8)));
 const walk=makeWalk(T,root,profile);
 const preserveComponents=[original,win,plinth];
 return {root,shell,walk,original,profile,preserveComponents,podiumClearance:dist(s.floor)-15.2};
}
