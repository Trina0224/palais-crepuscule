// Native, bounded 1F lobby / stair / west 2F receiving walk.
export const retailStairSpec=Object.freeze({center:[-7.8,-14.181793068761735],
 tangent:[Math.sqrt(3)/2,.5],normal:[-.5,Math.sqrt(3)/2],headroom:2.10,
 rise:1/6,going:.27,flightSteps:18,clearWidth:1.34,uStart:-2.49,lowerV:2.44,upperV:4.12,halfWidth:.67,
 turnDepth:1.50,bridgeEnd:-7.15,foyer:[0,7.48],opening:[-1.84,.42],doorHead:2.4});
export function buildRetailStair1F2F(T,stage,receiving,f=retailStairSpec,west=null){
 const {root:foyer,world:old}=stage;
 if(!foyer||!old||!receiving?.root)throw Error('Retail stair datum missing');
 const root=new T.Group();root.name='Independent retail continuous 1F and 2F walk';
 root.position.set(f.center[0],0,f.center[1]);
 const at=(u,v)=>[u*f.tangent[0]+v*f.normal[0],u*f.tangent[1]+v*f.normal[1]];
 const project=(x,z)=>[x*f.tangent[0]+z*f.tangent[1],x*f.normal[0]+z*f.normal[1]];
 const material=new T.MeshStandardMaterial({color:0xbcb2a3,roughness:.84}),
  wood=new T.MeshStandardMaterial({color:0x746453,roughness:.72}),
  steel=new T.MeshStandardMaterial({color:0x60615b,roughness:.64});
 const elements=[],supports=[];
 const mesh=(name,w,h,d,x,y,z,m=material,angle=0,parent=root)=>{
  if(Math.min(w,h,d)<1e-6)throw Error('Degenerate retail stair component');
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.name=name;o.position.set(x,y,z);
  o.rotation.y=angle;parent.add(o);return o;
 };
 const platform=(name,u0,u1,v0,v1,top,depth=.14,mount=.075)=>{
  const [x,z]=at((u0+u1)/2,(v0+v1)/2);
  const m=mesh(name,u1-u0,depth,v1-v0+2*mount,x,top-depth/2,z,material,-Math.PI/6);
  supports.push({range:[u0,u1,v0,v1],top});return m;
 };
 const lo=f.uStart, hi=lo+f.flightSteps*f.going, w=f.halfWidth;
 for(let i=0;i<f.flightSteps;i++){
  const a=lo+i*f.going,b=a+f.going,c=hi-i*f.going,d=c-f.going;
  elements.push(platform('Retail lower stair tread '+(i+1),a,b,f.lowerV-w,f.lowerV+w,(i+1)*f.rise,f.rise));
  elements.push(platform('Retail upper stair tread '+(i+1),d,c,f.upperV-w,f.upperV+w,3+(i+1)*f.rise,f.rise));
 }
 const lower=platform('Retail lower turning platform',lo-1.34,lo,f.lowerV-w,f.upperV+w,0);
 const mid=platform('Retail mid-turn platform',hi,hi+f.turnDepth,f.lowerV-w,f.upperV+w,3);
 const [fx,fz]=f.foyer, [tx,tz]=at(lo-.67,f.upperV),len=Math.hypot(tx-fx,tz-fz),
  ux=(tx-fx)/len,uz=(tz-fz)/len,vx=-uz,vz=ux;
 const tie=mesh('Retail 1F supported lobby tie',len+.28,.14,f.clearWidth,(fx+tx)/2,-.07,(fz+tz)/2,material,-Math.atan2(uz,ux));
 const wall=foyer.getObjectByName('Retail closed inner boundary'),sign=foyer.getObjectByName('Retail lobby wayfinding');
 if(!wall||wall.parent!==foyer||Math.abs(wall.position.z-6.62)>.001)throw Error('Retail lobby wall datum drift');
 const box=wall.geometry.parameters, left=wall.position.x-box.width/2,right=wall.position.x+box.width/2;
 const y0=wall.position.y-box.height/2,y1=wall.position.y+box.height/2;
 const [a,b]=f.opening;
 if(!(-2.2<a&&b<2.2&&f.doorHead<y1&&y0===0))throw Error('Retail stair doorway outside original wall');
 const wallPiece=(name,x,X,y,Y)=>mesh(name,X-x,Y-y,box.depth,(x+X)/2,(y+Y)/2,wall.position.z,wall.material);
 wallPiece('Retail stair doorway left jamb',left,a,y0,y1);
 wallPiece('Retail stair doorway right jamb',b,right,y0,y1);
 wallPiece('Retail stair doorway head',a,b,f.doorHead,y1);
 let placard;
 if(sign){placard=sign.clone();placard.name='Retail welcome sign relocated to retained lobby wall';placard.position.x=(right+b)/2;placard.scale.x=.62;root.add(placard);}
 const post=(u,v,y)=>{
  const [x,z]=at(u,v);mesh('Retail stair guard newel',.065,1.10,.065,x,y+.55,z,steel,-Math.PI/6);
 };
 const rail=(u0,v0,y0,u1,v1,y1,posts=true)=>{
  const [x0,z0]=at(u0,v0),[x1,z1]=at(u1,v1);
  const a=new T.Vector3(x0,y0+1.07,z0),b=new T.Vector3(x1,y1+1.07,z1),d=b.clone().sub(a);
  for(const [dy,th,mat] of [[0,.065,wood],[-.52,.032,steel],[-.79,.027,steel]]){
   const o=mesh('Retail continuous stair guard rail',th,d.length(),th,(x0+x1)/2,(a.y+b.y)/2+dy,(z0+z1)/2,mat);
   o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/6));
  }
  if(posts){const n=Math.max(1,Math.ceil(Math.hypot(u1-u0,v1-v0)/.70));for(let j=0;j<=n;j++)post(u0+(u1-u0)*j/n,v0+(v1-v0)*j/n,y0+(y1-y0)*j/n);}
 };
 const guardW=w+.036;
 for(const v of [f.lowerV-guardW,f.lowerV+guardW])rail(lo,v,.12,hi,v,3);
 for(const v of [f.upperV-guardW,f.upperV+guardW])rail(hi,v,3.12,lo,v,6);
 rail(hi,f.lowerV-w,3,hi+f.turnDepth,f.lowerV-w,3,false);
 rail(hi+f.turnDepth,f.lowerV-w,3,hi+f.turnDepth,f.upperV+w,3);
 rail(hi+f.turnDepth,f.upperV+w,3,hi,f.upperV+w,3,false);
 rail(hi,f.lowerV+w,3,hi,f.upperV-w,3);
 const arrows=new T.BufferGeometry(), arrowPoints=[];
 const arrow=(x,z,y,ax,az)=>{
  arrowPoints.push(x+ax*.22,y+.006,z+az*.22,x-ax*.18+az*.13,y+.006,z-az*.18-ax*.13,x-ax*.18-az*.13,y+.006,z-az*.18+ax*.13);
 };
 for(const k of [.11,.35,.60,.86])arrow(fx+(tx-fx)*k,fz+(tz-fz)*k,0,ux,uz);
 const [mx,mz]=at(hi+.75,(f.lowerV+f.upperV)/2);arrow(mx,mz,3,f.normal[0],f.normal[1]);
 arrows.setAttribute('position',new T.Float32BufferAttribute(arrowPoints,3));
 const guide=new T.Mesh(arrows,new T.MeshBasicMaterial({color:0x777467,side:T.DoubleSide}));
 guide.name='Retail stair orientation inlay';root.add(guide);
 // This class samples the actual support intervals, rather than deriving
 // altitude from progress through a camera animation. Y survives every key.
 const tiny=1e-5, r=.26, rise=f.rise+.007;
 const inside=(a,b,c,d,x,z)=>x>=a-tiny&&x<=b+tiny&&z>=c-tiny&&z<=d+tiny;
 const stairFoot=(x,z)=>{
  const [u,v]=project(x,z),set=[];
  if(inside(-.9,.9,7.15,21.85,x,z))set.push(stage.groundAt(z));
  const s=(x-fx)*ux+(z-fz)*uz, t=(x-fx)*vx+(z-fz)*vz;
  if(inside(-.14,len+.14,-w,w,s,t))set.push(0);
  for(const {range,top} of supports)if(inside(...range,u,v))set.push(top);
  // Only the verified west receiving lane is enabled, not the full ring.
  const finish=receiving.bounds?.stopU??-7.15;
  if(inside(finish-.40,lo,f.upperV-w,f.upperV+w,u,v)||west?.domain(x,z))set.push(6);
  return set;
 };
 const blocked=(x,z,y,extra=0)=>{
  if(y<.20&&z+extra>6.53&&z-extra<6.71&&(x-extra<a-tiny||x+extra>b+tiny))return true;
  return false;
 };
 const position=(x,z,previous)=>{
  if(![x,z,previous].every(Number.isFinite)||blocked(x,z,previous,r))return null;
  const floor=stairFoot(x,z).filter(h=>Math.abs(h-previous)<=rise).sort((a,b)=>b-a)[0];
  if(floor==null)return null;
  // Body-footprint support envelope, allowing the neighboring real tread
  // above/below a single step edge while blocking laterally unsupported air.
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,q=x+Math.cos(a)*r,t=z+Math.sin(a)*r;
   if(!stairFoot(q,t).some(h=>Math.abs(h-floor)<=2*f.rise+.010))return null;
  }
  return floor;
 };
 const local=(p)=>({x:p.x-f.center[0],z:p.z-f.center[1],y:p.y??stage.groundAt(p.z-f.center[1])});
 const global=({x,z,y})=>({x:x+f.center[0],z:z+f.center[1],y});
 const world={
  spawn:{...old.spawn,y:stage.groundAt(old.spawn.z-f.center[1])},local,
  eyeAt:p=>1.67+local(p).y,
  step(p,dx,dz){
   if(![dx,dz].every(Number.isFinite))return {...p};
   let {x,z,y}=local(p);
   const n=Math.ceil(Math.min(3,Math.hypot(dx,dz))/.045);
   if(!n)return global({x,z,y});
   const scale=Math.min(1,3/Math.hypot(dx,dz))/n;dx*=scale;dz*=scale;
   for(let i=0;i<n;i++){
    let h=position(x+dx,z+dz,y);
    if(h!=null){x+=dx;z+=dz;y=h;continue;}
    h=position(x+dx,z,y);if(h!=null){x+=dx;y=h;}
    h=position(x,z+dz,y);if(h!=null){z+=dz;y=h;}
   }
   return global({x,z,y});
  }
 };
 return {root,world,position,at,project,elements,lower,mid,tie,guide,oldWall:wall,oldSign:sign,
  path:[[0,21.5],[fx,fz],[tx,tz],at(lo-.67,f.lowerV),at(hi+.75,f.lowerV),at(hi+.75,f.upperV),at(receiving.bounds?.stopU??-7.15,f.upperV)]};
}
