// Horizontal comparison of an existing 5F chase with actual modeled 6F meshes.
// The mapped plan is evidence about the schematic renderer, not native interior.
export function checkChase6F(T,chase,plan5,plan6,nativeCore,legacyBlock,scale){
 const datum=plan6.y, {west,east,north,south}=chase, eps=1e-7;
 if(plan5.y!==20||datum!==24.5||scale!==3||east<=west||south<=north)throw Error('6F chase anchors changed');
 const core=nativeCore.children.find(o=>o.userData.floor==='6F'), yLo=datum-.75,yHi=datum+2.55;
 if(!core||core.userData.datum!==datum)throw Error('Native 6F core missing');
 const planes=[[0,west,1],[0,east,-1],[1,north,1],[1,south,-1]];
 function clip(poly,k,value,sign){
  const out=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],d=sign*(a[k]-value),e=sign*(b[k]-value);
   if(d>=0)out.push(a);
   if((d>=0)!==(e>=0)){const t=d/(d-e);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  }return out;
 }
 const area=poly=>Math.abs(poly.reduce((q,p,i)=>{const n=poly[(i+1)%poly.length];return q+p[0]*n[1]-p[1]*n[0];},0))*.5;
 function measure(mesh,d,slab=false){
  mesh.updateWorldMatrix(true,false);const b=new T.Box3().setFromObject(mesh,true);
  if(b.min.x/d>=east-eps||b.max.x/d<=west+eps||b.min.z/d>=south-eps||b.max.z/d<=north+eps||b.min.y>=yHi||b.max.y<=yLo)return 0;
  const idx=mesh.geometry.index,p=mesh.geometry.attributes.position;
  const at=i=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(mesh.matrixWorld);
  let sum=0;
  for(let i=0;i<(idx?.count??p.count);i+=3){
   const vertices=[at(i),at(i+1),at(i+2)];
   if(slab&&vertices.some(v=>Math.abs(v.y-datum)>1e-5))continue;
   const a=area(planes.reduce((poly,[k,value,sign])=>clip(poly,k,value,sign),vertices.map(v=>[v.x/d,v.z/d])));
   if(a>eps){if(!slab)return a;sum+=a;}
  }return sum;
 }
 const visit=(group,filter)=>{const list=[];group.traverse(o=>{if(o.isMesh&&filter(o))list.push(o);});return list;};
 const sl=(g,d,f)=>visit(g,f).reduce((s,m)=>s+measure(m,d,true),0);
 const hits=(g,d,f)=>visit(g,f).filter(m=>measure(m,d)>eps).length;
 const roles=o=>o.userData.core, tag=o=>o.userData.structure;
 // Use actual source transforms even if the previous requested mode displayed a separated section.
 for(const group of [plan5.group,plan6.group]){
  if(Math.abs(group.position.y)>eps)throw Error('Run comparison in single-floor display');
 }
 const coreEast= new T.Box3().setFromObject(core,true);
 return {
  datum,area:(east-west)*(south-north),
  nativeSlab:sl(core,1,o=>roles(o)==='slab'),
  nativeFrame:hits(nativeCore,1,o=>!!roles(o)&&!['slab','route','route-joint','sill','room-interface'].includes(roles(o))),
  nativeRoute:hits(core,1,o=>roles(o)==='route'||roles(o)==='route-joint'),
  nativeSouthGap:Math.max(0,north-coreEast.max.z),
  shell:measure(legacyBlock,1)>eps,
  projectedSlab:sl(plan6.group,scale,o=>o.userData.surface==='slab'),
  projectedBeam:hits(plan5.group,scale,o=>tag(o)==='beam'||tag(o)==='transfer')+hits(plan6.group,scale,o=>tag(o)==='beam'||tag(o)==='transfer'),
  projectedCore:hits(plan6.group,scale,o=>tag(o)==='coreWall'||tag(o)==='column'),
  projectedRoute:hits(plan6.routeGuide,scale,()=>true),
 };
}
