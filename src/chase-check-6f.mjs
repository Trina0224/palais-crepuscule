// Union projected polygons, not triangle/mesh operand areas. Sweep between
// all vertex X coordinates and boundary crossings; interval length is linear in each strip.
export function unionArea6F(polys){
 const eps=1e-9, edges=[], xs=[];
 for(const p of polys)for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length];xs.push(a[0]);
  if(Math.abs(b[0]-a[0])>eps){
   const m=(b[1]-a[1])/(b[0]-a[0]);edges.push({lo:Math.min(a[0],b[0]),hi:Math.max(a[0],b[0]),m,c:a[1]-m*a[0]});
  }
 }
 for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){
  const a=edges[i],b=edges[j];if(Math.abs(a.m-b.m)<eps)continue;
  const x=(b.c-a.c)/(a.m-b.m);
  if(x>Math.max(a.lo,b.lo)+eps&&x<Math.min(a.hi,b.hi)-eps)xs.push(x);
 }
 xs.sort((a,b)=>a-b);let total=0;
 for(let i=1;i<xs.length;i++){
  const width=xs[i]-xs[i-1];if(width<=eps)continue;
  const x=(xs[i]+xs[i-1])/2, intervals=[];
  for(const p of polys){
   const z=[];
   for(let k=0;k<p.length;k++){
    const a=p[k],b=p[(k+1)%p.length];
    if(Math.min(a[0],b[0])<x&&x<Math.max(a[0],b[0]))z.push(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]));
   }
   if(z.length>=2)intervals.push([Math.min(...z),Math.max(...z)]);
  }
  intervals.sort((a,b)=>a[0]-b[0]);let hi=-Infinity,len=0;
  for(const [a,b] of intervals){len+=Math.max(0,b-Math.max(a,hi));hi=Math.max(hi,b);}
  total+=len*width;
 }
 return total;
}

// Horizontal comparison of an existing 5F chase with actual modeled 6F meshes.
// The mapped plan is evidence about the schematic renderer, not native interior.
export function checkChase6F(T,chase,plan5,plan6,nativeCore,legacyBlock,scale,attachments=[]){
 const datum=plan6.y, {west,east,north,south}=chase, eps=1e-7;
 if(plan5.y!==20||datum!==24.5||scale!==3||east<=west||south<=north)throw Error('6F chase anchors changed');
 const extra=[...new Set(attachments)].filter(g=>g.userData.native6F==='receiving'&&g.userData.datum===datum);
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
 function measure(mesh,d,slab=false,collect=null){
  mesh.updateWorldMatrix(true,false);const b=new T.Box3().setFromObject(mesh,true);
  if(b.min.x/d>=east-eps||b.max.x/d<=west+eps||b.min.z/d>=south-eps||b.max.z/d<=north+eps||b.min.y>=yHi||b.max.y<=yLo)return 0;
  const idx=mesh.geometry.index,p=mesh.geometry.attributes.position;
  const at=i=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(mesh.matrixWorld);
  let sum=0;
  for(let i=0;i<(idx?.count??p.count);i+=3){
   const vertices=[at(i),at(i+1),at(i+2)];
   if(slab&&vertices.some(v=>Math.abs(v.y-datum)>1e-5))continue;
   const poly=planes.reduce((poly,[k,value,sign])=>clip(poly,k,value,sign),vertices.map(v=>[v.x/d,v.z/d]));
   const a=area(poly);
   if(a>eps){if(!slab)return a;collect?.push(poly);sum+=a;}
  }return sum;
 }
 const visit=(group,filter)=>{const list=[];group.traverse(o=>{if(o.isMesh&&filter(o))list.push(o);});return list;};
 const faces=(g,d,f,out)=>{for(const m of visit(g,f))measure(m,d,true,out);return out;};
 const nativeFaces=faces(core,1,o=>o.userData.core==='slab',[]);
 for(const g of extra)faces(g,1,o=>o.userData.receivingRole==='slab',nativeFaces);
 const hits=(g,d,f)=>visit(g,f).filter(m=>measure(m,d)>eps).length;
 const roles=o=>o.userData.core, tag=o=>o.userData.structure;
 // Use actual source transforms even if the previous requested mode displayed a separated section.
 for(const group of [plan5.group,plan6.group]){
  if(Math.abs(group.position.y)>eps)throw Error('Run comparison in single-floor display');
 }
 const coreEast= new T.Box3().setFromObject(core,true);
 return {
  datum,area:(east-west)*(south-north),
  nativeSlab:unionArea6F(nativeFaces),
  nativeFrame:hits(nativeCore,1,o=>!!roles(o)&&!['slab','route','route-joint','sill','room-interface'].includes(roles(o))),
  nativeRoute:hits(core,1,o=>roles(o)==='route'||roles(o)==='route-joint')+extra.reduce((n,g)=>n+hits(g,1,o=>o.userData.receivingRole==='route'),0),
  nativeSouthGap:Math.max(0,north-coreEast.max.z),
  shell:measure(legacyBlock,1)>eps,
  projectedSlab:unionArea6F(faces(plan6.group,scale,o=>o.userData.surface==='slab',[])),
  projectedBeam:hits(plan5.group,scale,o=>tag(o)==='beam'||tag(o)==='transfer')+hits(plan6.group,scale,o=>tag(o)==='beam'||tag(o)==='transfer'),
  projectedCore:hits(plan6.group,scale,o=>tag(o)==='coreWall'||tag(o)==='column'),
  projectedRoute:hits(plan6.routeGuide,scale,()=>true),
 };
}
