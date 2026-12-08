// Plan coordinates for the standalone legacy-scale cutaway. Not the 3× plan.
export const section5F={
 west:10,east:22,north:-14,south:20,skin:.35,base:20,top:24.5,
 roomWest:13.65,roomEast:21.65,partition:.18,height:2.95,
 doorWidth:1.6,doorHeight:2.2,routeWidth:1.2,
 rooms:[
  {id:'5F-C-01',z0:.4,z1:9.4,door:2.75,bed:[18.15,7.72]},
  {id:'5F-C-02',z0:9.4,z1:19.35,door:12.25,bed:[18.15,17.52]},
 ],
 landing:{x0:10.35,x1:13.65,z0:-7.8,z1:-2.6,door:12.15},
 routes:[[[12.15,-3.65],[12.15,17.9]],[[12.15,2.75],[18,2.75]],[[12.15,12.25],[18,12.25]]]
};

// Dependencies are explicit for testability. The exact same renderer is
// inlined by the sync script, with no runtime import or new network request.
export function buildExteriorSection5F(T,s,eastFacade,legacyWingCBlock,{box,mesh,mat},joint=null){
 const g=new T.Group();g.name='5F legacy-scale cutaway';g.visible=false;
 const skin=mat(0xe8d8bb),wall=mat(0xd4a58d),floor=mat(0x625269),bed=mat(0x9b644a);
 const make=(parent,tag,x0,x1,y0,y1,z0,z1,m)=>{
  const o=box(x1-x0,y1-y0,z1-z0,m,(x1+x0)/2,(y1+y0)/2,(z1+z0)/2,parent);
  o.userData={pilot:tag};return o;
 };
 const part=(tag,x0,x1,z0,z1)=>make(g,tag,x0,x1,s.base,s.base+s.height,z0,z1,wall);
 // In the combined slice, the core renderer owns its entire footprint.
 const slab=(x0,x1,z0,z1)=>make(g,'slab',x0,x1,s.base-.24,s.base,z0,z1,floor);
 if(joint){
  const {west,east,north,south}=joint.footprint;
  slab(s.west,s.east,s.north,north);slab(s.west,s.east,south,s.south);
  slab(s.west,west,north,south);slab(east,s.east,north,south);
 }else slab(s.west,s.east,s.north,s.south);
 for(const [z0,z1] of [[s.north,s.north+s.skin],[s.south-s.skin,s.south]])make(g,'side-shell',s.west,s.east-s.skin,s.base,s.base+1,z0,z1,skin);
 make(g,'west-cut',s.west,s.west+s.skin,s.base,s.base+.72,s.north+s.skin,s.south-s.skin,skin);
 const {min,max}=new T.Box3().setFromObject(legacyWingCBlock,true);
 if(Math.abs(min.x-s.west)>1e-5||Math.abs(max.x-s.east)>1e-5||Math.abs(min.z-s.north)>1e-5||Math.abs(max.z-s.south)>1e-5)throw Error('C shell bounds changed; review cutaway');
 const panel=new T.Shape();
 panel.moveTo(-s.south,0);panel.lineTo(-s.north,0);panel.lineTo(-s.north,s.top-s.base);panel.lineTo(-s.south,s.top-s.base);panel.closePath();
 const detail=new T.Group();detail.name='5F original east window frames (clones)';g.add(detail);
 eastFacade.updateWorldMatrix(true,true);
 const windows=[];
 for(const child of eastFacade.children){
  if(!child.isGroup||child.position.y<s.base||child.position.y>=s.top)continue;
  const shapes=child.children[0]?.geometry?.parameters?.shapes;
  if(!shapes?.getPoints)throw Error('Missing east arch profile');
  const w=child.getWorldPosition(new T.Vector3());
  const hole=new T.Path();
  const points=shapes.getPoints(32);
  points.forEach((p,i)=>i?hole.lineTo(-w.z+p.x,w.y-s.base+p.y):hole.moveTo(-w.z+p.x,w.y-s.base+p.y));
  hole.closePath();panel.holes.push(hole);
  const clone=child.clone(true);
  child.matrixWorld.decompose(clone.position,clone.quaternion,clone.scale);
  detail.add(clone);
  windows.push([w.x,w.y,w.z]);
 }
 if(windows.length!==9)throw Error('Unexpected number of windows in 5F east wall');
 const east=mesh(new T.ExtrudeGeometry(panel,{depth:s.skin,bevelEnabled:false,curveSegments:32}),skin,s.east-s.skin,s.base,0,g);
 east.rotation.y=Math.PI/2;east.userData={pilot:'east-shell'};
 const x=s.roomWest,h=s.partition/2;
 for(const room of s.rooms){
  const {z0,z1,door,bed:[bx,bz]}=room;
  make(g,room.id+' floor',x+h,s.roomEast,s.base,s.base+.012,z0+h,z1-h,mat(room===s.rooms[0]?0xcda77e:0xc89a86));
  part('room partition',x-h,x+h,z0,door-s.doorWidth/2);
  part('room partition',x-h,x+h,door+s.doorWidth/2,z1);
  make(g,'door header',x-h,x+h,s.base+s.doorHeight,s.base+s.height,door-s.doorWidth/2,door+s.doorWidth/2,wall);
  part('room separation',x+h,s.roomEast,z0-h,z0+h);
  make(g,'furnishing',bx-1.1,bx+1.1,s.base+.012,s.base+.64,bz-1.2,bz+1.2,bed);
 }
 part('room separation',x+h,s.roomEast,s.rooms.at(-1).z1-h,s.rooms.at(-1).z1+h);
 const a=s.landing,gap=s.doorWidth/2;
 const entry=joint?.entry??a.z0;
 if(joint){
  part('north vestibule jamb',a.x0,a.door-gap,entry-h,entry+h);
  part('north vestibule jamb',a.door+gap,a.x1,entry-h,entry+h);
  make(g,'north vestibule header',a.door-gap,a.door+gap,s.base+s.doorHeight,s.base+s.height,entry-h,entry+h,wall);
 }else part('landing wall',a.x0,a.x1,a.z0-h,a.z0+h);
 part('landing wall',a.x1-h,a.x1+h,entry,a.z1);
 part('landing wall',a.x0+h,a.door-gap,a.z1-h,a.z1+h);
 part('landing wall',a.door+gap,a.x1-h,a.z1-h,a.z1+h);
 if(joint)make(g,'south vestibule header',a.door-gap,a.door+gap,s.base+s.doorHeight,s.base+s.height,a.z1-h,a.z1+h,wall);
 const guide=new T.MeshBasicMaterial({color:0x4cb6a4,transparent:true,opacity:.68,depthWrite:false});
 const routes=joint?[[[a.door,joint.footprint.south],[a.door,s.routes[0][1][1]]],...s.routes.slice(1)]:s.routes;
 for(const path of routes)for(let i=1;i<path.length;i++){
  const [ax,az]=path[i-1],[bx,bz]=path[i];
  const o=box(Math.hypot(bx-ax,bz-az),.012,s.routeWidth,guide,(ax+bx)/2,s.base+.034,(az+bz)/2,g);
  o.rotation.y=-Math.atan2(bz-az,bx-ax);o.userData={pilot:'route'};
 }
 g.userData={stage:'cutaway-only',windows,realExteriorLink:false};
 return g;
}
