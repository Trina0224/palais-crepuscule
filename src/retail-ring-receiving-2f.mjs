// Standalone native trial. Can be serialized by the single-file Worker.
export function buildRetailReceiving2F(T,options={}){
 const center=[-7.8,-14.181793068761735],level=6, inner=20/3, outer=13.70, referenceOuter=14.85;
 const divisions=192,K=Math.PI*2/divisions,H=.42,a=Math.sqrt(3)/2;
 const lo=60,hi=108, U=-2.49,V=4.12,half=.67,gap=[44,48],R=6.84;
 const root=new T.Group();root.name='Native 2F retail receiving sector';root.position.set(center[0],level,center[1]);
 const mesh=(part,name,geo,material)=>{
  const m=new T.Mesh(geo,material); m.name=name;part.add(m);return m;
 };
 const stone=new T.MeshStandardMaterial({color:0xc0b6a4,roughness:.8,side:T.DoubleSide});
 const bronze=new T.MeshStandardMaterial({color:0x68746b,roughness:.77});
 const point=(r,k)=>[r*Math.cos(k*K),r*Math.sin(k*K)];
 const uv=([x,z])=>[a*x+.5*z,-.5*x+a*z];
 const pos=(u,v)=>[a*u-.5*v,.5*u+a*v];
 const band=(r,f,t)=>Array.from({length:t-f+1},(_,i)=>point(r,f+i));
 const plate=(label,p)=>{
  const shape=new T.Shape();p.forEach(([x,z],i)=>i?shape.lineTo(x,z):shape.moveTo(x,z));shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:H,bevelEnabled:false});
  const m=mesh(root,label,g,stone);m.rotation.x=Math.PI/2;return m;
 };
 // Respect the exact 192-gon seam, not a circle or overlapping overlay.
 const innerSlice=band(inner,lo,hi);
 const floor=plate('2F native annular receiving slab',[...band(outer,lo,hi),...innerSlice.slice().reverse()]);
 const emptyCore=band(inner,0,divisions-1);
 function clip(poly,dist){
  const out=[];
  for(let j=0;j<poly.length;j++){
   const p=poly[j],q=poly[(j+1)%poly.length],x=dist(uv(p)),y=dist(uv(q));
   if(x>=0)out.push(p);
   if((x>=0)!==(y>=0)){const t=x/(x-y);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
  }
  return out;
 }
 let bridgePolygon=emptyCore;
 // Extra width under its protective rails; 1.34 m nominal clear between faces.
 for(const d of [([u])=>U-u,([,v])=>v-(V-.86),([,v])=>V+.86-v])bridgePolygon=clip(bridgePolygon,d);
 const bridge=plate('2F upper bridge precise no-overlap seam',bridgePolygon);
 const guards=new T.Group();guards.name='2F receiving fall protection';root.add(guards);
 const bar=(name,p,q,width=.14,h=1.10)=>{
  const [x,z]=p,[X,Z]=q,len=Math.hypot(X-x,Z-z);
  const m=mesh(guards,name,new T.BoxGeometry(len+.03,h,width),bronze);
  m.position.set((x+X)/2,h/2,(z+Z)/2);m.rotation.y=-Math.atan2(Z-z,X-x);return m;
 };
 for(let i=lo/2;i<hi/2;i++){
  if(!(i>=gap[0]&&i<gap[1]))bar('Retained inner guard '+i,point(R,2*i),point(R,2*i+2));
  bar('Receiving arc outer guard '+i,point(outer-.13,2*i),point(outer-.13,2*i+2));
 }
 for(const i of [lo,hi])bar('Closed end of bounded 2F sector '+i,point(R,i),point(outer-.13,i));
 for(const [sign,i] of [[-1,gap[1]],[1,gap[0]]]){
  const rr=V+sign*(half+.07),guard=point(R,2*i),[u]=uv(guard);
  const railPost=pos(u+.16,rr);
  bar('Continuous stair bridge guard '+sign,pos(U,rr),railPost);
  bar('Guard return closes former ring boundary '+sign,railPost,guard);
 }
 root.updateMatrixWorld(true);
 const landing={u0:-8.34,u1:-6.84,v0:3.37,v1:4.87,y:level};
 const bounds={center,level,inner,outer,referenceOuter,lo,hi,divisions,U,V,clear:1.34,R,gap,uv,pos};
 return {root,floor,bridge,landing,guards,bounds,bridgePolygon};
}
