// Native, no-cut guest-room threshold study. Uses the same assembled core and
// supported receiving floor as the service option, never the 3× schematic.
export function buildGuestEntry6F(T, coreSpec, receiving) {
 const {root,bay}=receiving;
 const role=o=>o.userData.receivingRole;
 const deck=bay.children.find(o=>role(o)==='slab');
 const y=root.userData.datum, x=coreSpec.guestAxis, h=coreSpec.routeWidth/2;
 const deckBounds=deck&&new T.Box3().setFromObject(deck,true);
 const {max:deckMax,min:deckMin}=deckBounds??{};
 const z=2.10,w=13.65,e=16.80,n=.80,s=5.50,half=.65,height=2.20,t=.16;
 if(!deck||y!==24.5||x!==12.15||h!==.6||Math.abs(deckMax.y-y)>1e-6||
    Math.abs(deckMin.z-coreSpec.footprint.south)>1e-6||
    e>deckMax.x-.10||w-t/2<deckMin.x||n<deckMin.z||s>deckMax.z||
    s>=root.userData.sweep[1][2])throw Error('Guest entry anchor or service separation changed');
 const g=new T.Group();g.name='6F C-guest doorway and room shell (cutaway)';g.visible=false;root.add(g);
 const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.83});
 const wall=mat(0xc4a5a0),jamb=mat(0xd7c1a7),floor=mat(0x928685);
 const route=new T.MeshBasicMaterial({color:0x63e1ac,opacity:.93,transparent:true,depthWrite:false,toneMapped:false});
 const box=(role,x0,x1,y0,y1,z0,z1,material)=>{
  const o=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),material);
  o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  o.userData.guestEntryRole=role;g.add(o);return o;
 };
 // Full-height split wall and lintel; no panel or transparent surface across the opening.
 for(const [a,b] of [[n,z-half],[z+half,s]])box('jamb',w-t/2,w+t/2,y,y+2.45,a,b,jamb);
 box('header',w-t/2,w+t/2,y+height,y+2.45,z-half,z+half,jamb);
 box('room-wall',w+t/2,e,y,y+2.45,n,n+t,wall);
 box('room-wall',w+t/2,e,y,y+2.45,s-t,s,wall);
 box('room-wall',e-t,e,y,y+2.45,n+t,s-t,wall);
 box('room-finish',w+t/2,e-t,y+.002,y+.008,n+t,s-t,floor);
 // Only paint the branch green. The already modeled core and gold stem are
 // shared up to the fork; the private branch never follows the service stem.
 const sweep=[[x-h,x+h,-1.40,z+h],[x+h,15.55,z-h,z+h]];
 const [u,v,a,b]=sweep[1];box('guest-route',u,v,y+.035,y+.043,a,b,route);
 g.userData={datum:y,door:{west:w-t/2,east:w+t/2,north:z-half,south:z+half,height},
   centerline:[[x,-1.4],[x,z],[15.55,z]],sweep,walkable:false,operable:false,
   sharedUntil:[x,z],independentBranch:sweep[1],room:{west:w+t/2,east:e-t,north:n+t,south:s-t}};
 return g;
}
