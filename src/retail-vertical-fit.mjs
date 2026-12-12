// Rendering-neutral stair fit geometry, not a modification to either floor.
export const fit=Object.freeze({
 center:[-7.8,-14.181793068761735],
 tangent:[Math.sqrt(3)/2,.5],normal:[-.5,Math.sqrt(3)/2],
 headroom:2.10,rise:1/6,going:.27,flightSteps:18,clearWidth:1.34,
 uStart:-2.49,lowerV:2.44,upperV:4.12,halfWidth:.67,
 turnDepth:1.50,bridgeEnd:-7.15,foyer:[0,7.48],
});
export function buildRetailVerticalTrial(T,f=fit){
 const at=(u,v)=>[u*f.tangent[0]+v*f.normal[0],u*f.tangent[1]+v*f.normal[1]];
 const root=new T.Group();root.name='Non-installed retail vertical fit candidate';
 root.position.set(f.center[0],0,f.center[1]);
 const solid=new T.MeshStandardMaterial({side:T.DoubleSide,color:0xbbac95});
 const walk=new Set(),steps=[];
 const platform=(name,u0,u1,v0,v1,top,thickness=.13)=>{
  const [x,z]=at((u0+u1)/2,(v0+v1)/2);
  const m=new T.Mesh(new T.BoxGeometry(u1-u0,thickness,v1-v0),solid);
  m.name=name;m.position.set(x,top-thickness/2,z);m.rotation.y=-Math.PI/6;
  root.add(m);walk.add(m);return m;
 };
 const base=f.uStart,end=base+f.flightSteps*f.going,w=f.halfWidth;
 // Each ascending step ends in a real top tread. The last tread of each flight
 // is flush with its landing, making the platform boundaries measurable.
 for(let k=0;k<f.flightSteps;k++){
  const a=base+k*f.going,b=a+f.going,lo=(k+1)*f.rise;
  const c=end-k*f.going,d=c-f.going,hi=3+(k+1)*f.rise;
  steps.push({id:'lower '+(k+1),u0:a,u1:b,v:f.lowerV,y:lo,mesh:platform('Lower tread '+(k+1),a,b,f.lowerV-w,f.lowerV+w,lo,f.rise)});
  steps.push({id:'upper '+(k+1),u0:d,u1:c,v:f.upperV,y:hi,mesh:platform('Upper tread '+(k+1),d,c,f.upperV-w,f.upperV+w,hi,f.rise)});
 }
 platform('Mid-turn landing',end,end+f.turnDepth,f.lowerV-w,f.upperV+w,3);
 platform('Lower turning pad',base-1.34,base,f.lowerV-w,f.lowerV+w,0);
 platform('Upper bridge to annular floor',f.bridgeEnd,base,f.upperV-w,f.upperV+w,6);
 const low=at(base-.67,f.lowerV),[x,z]=f.foyer,heading=Math.atan2(low[1]-z,low[0]-x);
 const length=Math.hypot(low[0]-x,low[1]-z);
 const floor=new T.Mesh(new T.BoxGeometry(length+.28,.14,f.clearWidth),solid);
 floor.name='Lower foyer tie-in proposal';floor.position.set((x+low[0])/2,-.07,(z+low[1])/2);floor.rotation.y=-heading;
 root.add(floor);walk.add(floor);
 const bridge={u0:f.bridgeEnd,u1:base,v0:f.upperV-w,v1:f.upperV+w,y:6};
 const turn={u0:end,u1:end+f.turnDepth,v0:f.lowerV-w,v1:f.upperV+w,y:3};
 return {root,at,steps,walk,bridge,turn,low,heading,length};
}
