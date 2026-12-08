// Bounded C-wing native-scale mock-up. It does not cut the legacy exterior.
export const elevatorCore={
 floors:[{id:'4F',datum:15},{id:'5F',datum:20},{id:'6F',datum:24.5}],
 footprint:{west:10.35,east:16.25,north:-13.65,south:.4},
 shafts:[{id:'C-L1',west:10.7,east:13.1,north:-13.3,front:-9.8,center:11.9},
         {id:'C-L2',west:13.45,east:15.85,north:-13.3,front:-9.8,center:14.65}],
 floorThickness:.24,pier:.18,doorWidth:1.5,doorHeight:2.3,routeWidth:1.2,
 thresholdDepth:.12,guestAxis:12.15,landingExit:-2.6,hallTurn:-7.45,
};

export function buildElevatorCore(T,s,section5F,legacyLevels,legacyWingCBlock,{box,mat},only5F=false){
 const g=new T.Group();g.name='C wing native-scale elevator core';g.visible=false;
 const {west,east,north,south}=s.footprint,[l,r]=s.shafts,f=l.front,p=s.pier/2,opening=s.doorWidth/2;
 const {min,max}=new T.Box3().setFromObject(legacyWingCBlock,true);
 const a=section5F.landing;
 if(north<=min.z||south>max.z||west<=min.x||east>=max.x||
    s.floors.some(v=>legacyLevels[Number(v.id[0])-1]!==v.datum)||
    s.floors[1].datum!==section5F.base||s.guestAxis!==a.door||s.landingExit!==a.z1||south!==section5F.rooms[0].z0)
  throw Error('Native-scale core anchor changed; review trial geometry');
 const gold=mat(0xc89656),stone=mat(0x847187),back=mat(0xaf7c70),partition=mat(0xdab6a0);
 const teal=new T.MeshBasicMaterial(only5F?{color:0x0e8877,transparent:true,opacity:.78,depthWrite:false,toneMapped:false}:{color:0x67d3bf,depthWrite:false});
 const violet=new T.MeshBasicMaterial(only5F?{color:0x7555a7,transparent:true,opacity:.77,depthWrite:false,toneMapped:false}:{color:0xc9aaff,depthWrite:false});
 const slab5=mat(0xe3c496);
 const mk=(parent,role,x0,x1,y0,y1,z0,z1,m,details={})=>{
   if(x1<=x0||y1<=y0||z1<=z0)throw Error('Invalid core block '+role);
   const o=box(x1-x0,y1-y0,z1-z0,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,parent);
   o.userData={core:role,...details}; return o;
 };
 const route=(parent,ax,az,bx,bz,y,m)=>{
   const o=box(Math.hypot(bx-ax,bz-az),.008,s.routeWidth,m,(ax+bx)/2,y+.022,(az+bz)/2,parent);
   o.rotation.y=-Math.atan2(bz-az,bx-ax);o.userData={core:'route'};
 };
 // Real slab holes via disjoint rectangular pieces, not stencil or opaque overlays.
 // The shaft edge at front also carries each landing door's non-bridging sill.
 for(const [i,{id,datum:y}] of s.floors.entries()){
  if(only5F&&i!==1)continue;
  const parent=new T.Group();parent.name='elevator landing '+id;parent.userData={floor:id,datum:y};g.add(parent);
  const slab=(x0,x1,z0,z1)=>mk(parent,'slab',x0,x1,y-s.floorThickness,y,z0,z1,i===1?slab5:stone);
  slab(west,east,north,l.north);slab(west,east,f,south);
  for(const [x0,x1] of [[west,l.west],[l.east,r.west],[r.east,east]])slab(x0,x1,l.north,f);
  // 5F uses the same approach coordinate as the existing room trial. Repeat landings
  // at 4F and 6F without claiming connections to either program or legacy stair.
  const x=s.guestAxis;
  route(parent,x,s.hallTurn,x,south,y,teal);
  const hWidth=s.routeWidth/2;
  const joint=(u,m)=>mk(parent,'route-joint',u-hWidth,u+hWidth,y+.018,y+.026,s.hallTurn-hWidth,s.hallTurn+hWidth,m);
  joint(x,teal);
  for(const h of s.shafts){
   const u=h.center,lo=u-opening,hi=u+opening;
   mk(parent,'sill',lo,hi,y-.055,y,f-s.thresholdDepth,f+.04,gold,{shaft:h.id});
   // Face frame is entirely on the lobby side of the shaft opening.
   mk(parent,'jamb',h.west,lo,y,y+s.doorHeight+.20,f,f+s.pier,partition,{shaft:h.id});
   mk(parent,'jamb',hi,h.east,y,y+s.doorHeight+.20,f,f+s.pier,partition,{shaft:h.id});
   mk(parent,'header',lo,hi,y+s.doorHeight,y+s.doorHeight+.20,f,f+s.pier,gold,{shaft:h.id});
   route(parent,x,s.hallTurn,u,s.hallTurn,y,violet);
   joint(u,violet);
   route(parent,u,s.hallTurn,u,f+.02,y,violet);
  }
  // Layered side returns delineate a lobby without obscuring the section cut.
  mk(parent,'vestibule-return',east-s.pier,east,y,y+.88,f,-5.9,back);
  mk(parent,'vestibule-return',west,west+s.pier,y,y+.88,f,-5.9,back);
  if(i===1){
   const o=mk(parent,'room-interface',x-.6,x+.6,y+.008,y+.017,s.landingExit-.035,s.landingExit+.035,gold);
   o.userData.anchor=only5F?'5F south vestibule opening':'5F room trial landing exit; models remain independent';
  }
 }
 // Continuous squared structural corners and a rear cutaway wall. No mesh
 // crosses either vertical clear shaft interior or plugs it at storey lines.
 const y0=(only5F?s.floors[1]:s.floors[0]).datum-s.floorThickness,y1=(only5F?s.floors[1].datum+2.95:s.floors.at(-1).datum+2.65);
 mk(g,'rear-wall',west,east,y0,y1,north,l.north,back);
 const yEdges=only5F?[s.floors[1].datum,s.floors[1].datum+2.95]:s.floors.map(o=>o.datum);
 for(const [x0,x1] of [[west,l.west],[l.east,r.west],[r.east,east]]){
  mk(g,'shaft-edge',x0,x1,y0,y1,l.north,l.north+.22,partition);
  mk(g,'shaft-edge',x0,x1,y0,y1,f-.22,f,partition);
  for(let j=0;j<yEdges.length-1;j++)
   mk(g,'shaft-side-rail',x0,x1,yEdges[j]+.36,yEdges[j]+.48,l.north+.22,f-.22,back);
 }
 g.userData={stage:'cutaway-only',floors:only5F?[s.floors[1]]:s.floors,realExteriorLink:false,operable:false,walkable:false};
 return g;
}
