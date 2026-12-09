// One native-scale receiving bay, isolated from the active walking/exterior scenes.
export function buildReceiving6F(T,c,s,opts,core,lower){
 const y=c.floors.find(a=>a.id==='6F')?.datum,z0=c.footprint.south,x0=c.footprint.west,x1=16.95,z1=9.50,x=c.guestAxis;
 const {chase}=opts, tx=(chase.west+chase.east)/2,zTurn=6.48,zEnd=7.13,r=.60,bottom=y-.24,beamBottom=bottom-.34;
 if(y!==24.5||x0!==10.35||z0!==.40||z1> s.south||chase.north-zEnd<=r-.001||x+r>c.footprint.east||x-r<x0||chase.east>x1)throw Error('Receiving trial anchor changed');
 const root=new T.Group();root.name='native 6F receiving and service approach';root.visible=false;
 const bay=new T.Group();bay.userData={native6F:'receiving',datum:y};bay.name='registered sibling receiving bay';
 root.add(core,bay,lower);core.visible=true;lower.visible=true;
 for(const g of core.children)g.visible=g.userData.floor==='6F';
 lower.traverse(o=>{if(o.isMesh)o.visible=(o.userData.core??o.userData.pilot)==='slab';});
 const m=(color)=>new T.MeshStandardMaterial({color,roughness:.85});
 const floor=m(0xb4b3ad),structure=m(0x708c89),amber=new T.MeshBasicMaterial({color:0xffd176,transparent:true,opacity:.84,depthWrite:false});
 const sealed=m(0xa66e75),trim=m(0x9eaaa8);
 const box=(role,u,v,lo,hi,a,b,mat)=>{
  const o=new T.Mesh(new T.BoxGeometry(v-u,hi-lo,b-a),mat);
  o.position.set((u+v)/2,(lo+hi)/2,(a+b)/2);o.userData={receivingRole:role};bay.add(o);return o;
 };
 box('slab',x0,x1,bottom,y,z0,z1,floor);
 for(const a of [10.68,16.55]){
  box('bearing-beam',a-.16,a+.16,beamBottom,bottom,z0,z1,structure);
  for(const b of [1.05,8.87])box('bearing-post',a-.15,a+.15,s.base,beamBottom,b-.15,b+.15,structure);
 }
 const route=[[x,z0],[x,zTurn],[tx,zTurn],[tx,zEnd]];
 const sweep=[[x-r,x+r,z0,zTurn+r],[x-r,tx+r,zTurn-r,zTurn+r],[tx-r,tx+r,zTurn-r,zEnd]];
 for(const [u,v,a,b] of sweep)box('route',u,v,y+.026,y+.031,a,b,amber);
 // Outline only; the slab underneath stays solid, and this is not a chase opening.
 box('chase-marker',chase.west,chase.east,y+.012,y+.021,chase.north,chase.south,sealed);
 box('stop-marker',tx-r,tx+r,y+.032,y+.045,zEnd-.05,zEnd+.015,sealed);
 for(const a of [x0,x1-.1])box('edge-guard',a,a+.1,y,y+.86,z0+.30,z1,trim);
 box('edge-guard',x0,x1,y,y+.86,z1-.1,z1,trim);
 root.userData={datum:y,walkable:false,operable:false,route,sweep};
 return {root,bay};
}
