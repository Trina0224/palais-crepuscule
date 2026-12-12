// Existing outdoor terrace only: measured installed world geometry, not a numbered floor.
export function projectNativeTerracePlan(T,{deck,basin,stair=[],rim=[],rear=[],authoredDatum}={}){
 if(!deck?.isMesh||!basin?.isMesh)return {available:false};
 const eps=.00015,f=n=>Math.round(n*1000)/1000;
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 function each(mesh,fn){
  if(!mesh?.isMesh||!mesh.geometry?.attributes?.position?.count)return;
  mesh.updateWorldMatrix(true,false);
  const g=mesh.geometry,pos=g.attributes.position,ix=g.index,total=ix?.count??pos.count;
  const {start,count}=g.drawRange,end=Math.min(total,start+count);
  const sets=Array.isArray(mesh.material)
   ?g.groups.filter(x=>mesh.material[x.materialIndex]&&mesh.material[x.materialIndex].visible!==false).map(x=>[Math.max(start,x.start),Math.min(end,x.start+x.count)])
   :mesh.material?.visible===false?[]:[[start,end]];
  for(const [from,to] of sets)for(let i=from;i+2<to;i+=3){
   a.fromBufferAttribute(pos,ix?ix.getX(i):i).applyMatrix4(mesh.matrixWorld);
   b.fromBufferAttribute(pos,ix?ix.getX(i+1):i+1).applyMatrix4(mesh.matrixWorld);
   c.fromBufferAttribute(pos,ix?ix.getX(i+2):i+2).applyMatrix4(mesh.matrixWorld);fn(a,b,c);
  }
 }
 function box(mesh){
  mesh.updateWorldMatrix(true,false);
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
 }
 const center=box(deck).getCenter(new T.Vector3());
 const xy=v=>[f(v.x),f(v.z)];
 const poly=q=>'M'+q.map(v=>v.join(',')).join('L')+'Z';
 function hull(points){
  const all=[...new Map(points.map(q=>[q.join(','),q])).values()].sort((q,p)=>q[0]-p[0]||q[1]-p[1]);
  const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const half=points=>{const q=[];for(const p of points){while(q.length>1&&orient(q.at(-2),q.at(-1),p)<=1e-10)q.pop();q.push(p);}return q.slice(0,-1);};
  return all.length>=3?[...half(all),...half(all.slice().reverse())]:all;
 }
 function top(mesh){
  let y=-Infinity;
  each(mesh,(a,b,c)=>{y=Math.max(y,a.y,b.y,c.y);});
  const pts=[];
  each(mesh,(a,b,c)=>{
   if(Math.min(a.y,b.y,c.y)<y-eps)return;
   if((b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>eps)pts.push(xy(a),xy(b),xy(c));
  });
  return {y,p:hull(pts)};
 }
 function projected(mesh){
  const pts=[];each(mesh,(a,b,c)=>pts.push(xy(a),xy(b),xy(c)));
  return hull(pts);
 }
 function area(p){return Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2);}
 function visit(root,fn){
  root.updateWorldMatrix(true,true);
  function recurse(o){if(o!==root&&!o.visible)return;if(o.isMesh&&o.geometry?.attributes?.position?.count)fn(o);for(const c of o.children)recurse(c);}
  recurse(root);
 }
 const terrace=top(deck),fountain=projected(basin);
 if(terrace.p.length<3||fountain.length<3||!Number.isFinite(terrace.y))return {available:false};
 const tread=stair.filter(o=>o.visible&&o.geometry?.parameters?.width===3.5&&o.geometry.parameters.height===.36).map(top).filter(q=>q.p.length>2);
 const bridges=stair.filter(o=>o.visible&&/stair guard return/i.test(o.name));
 const band=rim.concat(bridges).filter(o=>o.visible&&o.geometry?.parameters?.width===.22)
  .map(projected).filter(p=>p.length>2);
 const boundary=box(deck).clone().expandByScalar(7);
 const shapeY=terrace.y+.62, solids=[];
 function section(mesh){
  const b=box(mesh);
  if(shapeY<=b.min.y||shapeY>=b.max.y||b.max.x<boundary.min.x||b.min.x>boundary.max.x||b.max.z<boundary.min.z||b.min.z>boundary.max.z)return;
  const next=new Map(),edges=new Set(),verts=new Map();
  each(mesh,(a,b,c)=>{
   const pair=[];
   for(const [l,r] of [[a,b],[b,c],[c,a]])if((l.y<shapeY)!==(r.y<shapeY)){
    const t=(shapeY-l.y)/(r.y-l.y);
    pair.push([f(l.x+(r.x-l.x)*t),f(l.z+(r.z-l.z)*t)]);
   }
   if(pair.length!==2)return;
   const [p,q]=pair.map(v=>v.join(','));
   if(p===q)return;
   const id=[p,q].sort().join('/');
   if(edges.has(id))return;
   edges.add(id);verts.set(p,pair[0]);verts.set(q,pair[1]);
   if(!next.has(p))next.set(p,[]);if(!next.has(q))next.set(q,[]);
   next.get(p).push(q);next.get(q).push(p);
  });
  const dangling=[];
  while(edges.size){
   const [start,dest]=edges.values().next().value.split('/');
   edges.delete([start,dest].sort().join('/'));
   const path=[start,dest];let p=dest;
   while(p!==start){
    const q=(next.get(p)??[]).find(x=>edges.has([p,x].sort().join('/')));
    if(!q)break;
    edges.delete([p,q].sort().join('/'));path.push(q);p=q;
   }
   const points=path.map(v=>verts.get(v));
   if(p===start&&points.length>=4&&area(points)>.015)solids.push({p:points,s:mesh.name||mesh.geometry.type});
   else if(points.length>=2)dangling.push(points);
  }
  return dangling;
 }
 const outlines=[];
 for(const root of rear)if(root)visit(root,o=>{
  const lines=section(o)??[];
  for(const line of lines)outlines.push('M'+line.map(q=>q.join(',')).join('L'));
 });
 const bb=box(basin), basinCenter=bb.getCenter(new T.Vector3());
 function inside(p,x,z){
  let yes=false;
  for(let i=0;i<p.length;i++){
   const a=p[i],b=p[(i+1)%p.length];
   if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;
  }
  return yes;
 }
 const open=[[0,7],[-5,7],[5,7],[-9,2],[9,1],[0,-7],[0,0]].map(([x,z])=>[center.x+x,center.z+z])
  .find(([x,z])=>inside(terrace.p,x,z)&&!inside(fountain,x,z)&&!solids.some(q=>inside(q.p,x,z)));
 const markers=[];
 if(open)markers.push({label:'露天花園地面',x:open[0],z:open[1]});
 markers.push({label:'圓形噴泉・基座',x:basinCenter.x,z:basinCenter.z});
 if(tread.length){
  const points=tread[0].p;
  markers.push({label:'弧梯底端・幾何示意',x:points.reduce((s,q)=>s+q[0],0)/points.length,z:points.reduce((s,q)=>s+q[1],0)/points.length});
 }
 if(band.length){
  const choice=band.reduce((l,q)=>Math.max(...q.map(v=>v[1]))>Math.max(...l.map(v=>v[1]))?q:l,band[0]);
  markers.push({label:'露臺邊緣護欄',x:choice[0][0],z:choice[0][1]});
 }
 const pts=[...terrace.p,...tread.flatMap(q=>q.p),...band.flat()];
 const X=pts.map(q=>q[0]),Z=pts.map(q=>q[1]);
 const exact=(pad)=>[f(Math.min(...X)-pad),f(Math.min(...Z)-pad),f(Math.max(...X)-Math.min(...X)+pad*2),f(Math.max(...Z)-Math.min(...Z)+pad*2)];
 return {available:true,elevation:terrace.y,authoredDatum,deck:poly(terrace.p),fountain:poly(fountain),treads:tread.map(x=>poly(x.p)),rim:band.map(poly),
  rear:solids.map(o=>poly(o.p)),outline:outlines.join(''),overview:exact(5),detail:exact(1.5),
  labels:markers.map((m,i)=>({...m,x:f(m.x),z:f(m.z),id:i+1})),
  measures:{deckArea:area(terrace.p),deckBounds:[f(Math.min(...terrace.p.map(p=>p[0]))),f(Math.min(...terrace.p.map(p=>p[1]))),f(Math.max(...terrace.p.map(p=>p[0]))),f(Math.max(...terrace.p.map(p=>p[1])))],
   stairElevations:tread.map(t=>t.y),fountainBounds:[f(bb.min.x),f(bb.min.z),f(bb.max.x),f(bb.max.z)]}
 };
}
