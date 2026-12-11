import * as T from 'three';

const center=Object.freeze([-7.8,-14.181793068761735]);
const stop=(id,label,x,z)=>Object.freeze({id,label,x,z});
export const RETAIL_LOBBY=Object.freeze({
 center,y:0, radius:15.2, atrium:20/3, ceiling:15,
 routeWidth:1.8, portalHeight:3.2,
 reserve:Object.freeze({x:11.7,z:0,w:2.0,d:2.0,upperY:6,closed:true}),
 stops:Object.freeze([
 stop('arrival','戶外前庭',0,19.1),stop('door','入口',0,15.05),
 stop('welcome','迎賓櫃檯',0,5.4),stop('orientation','中庭與導覽',0,2.25),
 stop('lounge','休息區入口',-4.2,2.25),stop('seat','休息區',-4.2,5.2)
 ])
});
const R=RETAIL_LOBBY;
export const retailLegLengths=Object.freeze(R.stops.slice(1).map((b,i)=>Math.hypot(b.x-R.stops[i].x,b.z-R.stops[i].z)));
export const retailRouteLength=retailLegLengths.reduce((a,b)=>a+b,0);
export function retailRoutePoint(distance,offset=0){
 if(!Number.isFinite(distance)||!Number.isFinite(offset))throw new TypeError('Finite route coordinates required');
 let d=Math.max(0,Math.min(retailRouteLength,distance));
 for(let i=0;i<retailLegLengths.length;i++){
  const len=retailLegLengths[i];
  if(d<=len||i===retailLegLengths.length-1){
   const a=R.stops[i],b=R.stops[i+1],dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
   return {x:a.x+dx*d-dz*offset,z:a.z+dz*d+dx*offset,dx,dz};
  }
  d-=len;
 }
}
const TAU=2*Math.PI,N=192;
const vertex=(rad,i)=>[rad*Math.cos(i*TAU/N),rad*Math.sin(i*TAU/N)];
export function buildRetailLobby1F(){
 const root=new T.Group();root.name='Building 2 | independent 1F';root.position.set(R.center[0],0,R.center[1]);
 const group=n=>{const g=new T.Group();g.name=n;root.add(g);return g;};
 const surfaces=group('actual floor support'),solids=group('façade and fixtures'),guards=group('guard edges'),
       materialNotes=group('flush graphic inlays');
 const mats=Object.fromEntries(Object.entries({stone:0xd8d2c6,deck:0x999c94,oak:0xb0926c,
  glass:0xc3d6d4,gallery:0xf0ede4,linen:0xc1c8bf,route:0x526d68,moss:0x6f7f65,guide:0x343b3e,void:0xc2ccc1})
  .map(([k,color])=>[k,new T.MeshStandardMaterial({color,roughness:.86,side:T.DoubleSide,transparent:k==='glass',opacity:k==='glass'?.22:1,depthWrite:k!=='glass'})]));
 const solid=(into,name,geo,key,x=0,y=0,z=0)=>{
  const m=new T.Mesh(geo,mats[key]);m.name=name;m.position.set(x,y,z);into.add(m);return m;
 };
 const box=(into,name,key,x,z,w,d,h,base=0)=>solid(into,name,new T.BoxGeometry(w,h,d),key,x,base+h/2,z);
 function polygon(into,name,key,pts,depth,y=0){
  const shape=new T.Shape();pts.forEach(([x,z],i)=>i?shape.lineTo(x,z):shape.moveTo(x,z));shape.closePath();
  const m=solid(into,name,depth?new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}):new T.ShapeGeometry(shape),key,0,y,0);m.rotation.x=Math.PI/2;return m;
 }
 function bar(into,name,key,a,b,width,h,base=0,overlap=0){
  const m=box(into,name,key,(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])+overlap,width,h,base);
  m.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);return m;
 }
 const disc=(rad)=>Array.from({length:N},(_,i)=>vertex(rad,i));
 const chamber=polygon(surfaces,'Y=0 retail lobby stone slab','stone',disc(R.radius),.42);
 const l=42,h=54, right=vertex(R.radius,l),left=vertex(R.radius,h);
 // Deck follows the SAME boundary vertices as the slab, edge to edge, not a height-staggered overlay.
 const arrival=polygon(surfaces,'Y=0 outdoor arrival apron','deck',
   [...Array.from({length:h-l+1},(_,j)=>vertex(R.radius,l+j)),[left[0],20.5],[right[0],20.5]],.42);
 for(const [a,b] of [[[left[0],left[1]],[left[0],20.5]],[[right[0],right[1]],[right[0],20.5]],[[left[0],20.5],[right[0],20.5]]])
  bar(guards,'independent apron edge','guide',a,b,.14,1.10,0,.08);
 for(let i=0;i<N;i++){
  const a=vertex(15.02,i),b=vertex(15.02,i+1),portal=i>=l&&i<h;
  if(portal){bar(solids,'portal head, never infill','oak',a,b,.25,.35,R.portalHeight,.018);continue;}
  bar(solids,'low stone sill','stone',a,b,.29,.65,0,.018);
  bar(solids,'perimeter glazing','glass',a,b,.20,3.95,.65,.018);
  if(i%8===0||i===h||i===l-1)bar(solids,'stone façade mullion','gallery',a,b,.32,4.60,0,.015);
 }
 // Atrium reading based on native transform: at ground, a solid floor under an open overhead volume.
 polygon(materialNotes,'flush central atrium floor finish','void',disc(R.atrium),0,.004);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  if(i===3||i===6||i===0)continue;
  const x=8.3*Math.cos(a),z=8.3*Math.sin(a);
  solid(solids,'perimeter gallery pier',new T.CylinderGeometry(.26,.31,5.65,12),'gallery',x,2.825,z);
 }
 const desk=box(solids,'reception oak desk','oak',2.75,5.4,1.03,3.10,1.03);
 box(solids,'reception limestone counter','stone',2.75,5.4,1.16,3.2,.055,1.03);
 box(solids,'department directory','guide',1.97,.55,.23,1.55,1.75);
 for(const [x,z] of [[-6.2,4.70],[-6.2,7.2]]){
  box(solids,'lounge oak base','oak',x,z,1.22,1.74,.42);
  box(solids,'lounge textile seat','linen',x,z,1.18,1.68,.10,.42);
  box(solids,'lounge back','linen',x-.55,z,.16,1.68,.47,.43);
 }
 box(solids,'low lounge stone table','stone',-5.05,6.75,1.1,1.13,.40);
 const reservation=box(guards,'closed future 2F link marker','guide',R.reserve.x,R.reserve.z,.23,2.0,1.12);
 const inscription=box(solids,'gallery orientation kiosk','oak',-2.2,.30,.48,1.15,1.32);
 // Graphic strip only; support is tested against the stone/arrival meshes, not the markings.
 for(let i=1;i<R.stops.length;i++){
  const a=R.stops[i-1],b=R.stops[i];
  bar(materialNotes,'flush directional inlay','route',[a.x,a.z],[b.x,b.z],.11,.012,0);
 }
 bar(materialNotes,'flush future link reservation','moss',[R.reserve.x,-1],[R.reserve.x,1],1.95,.014,0);
 root.updateMatrixWorld(true);
 return {root,surfaces,chamber,arrival,solids,guards,desk,reservation,inscription};
}
