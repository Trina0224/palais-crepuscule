// Native-size spatial study inside the unchanged 6F guest shell. Marked
// clearances are checked against physical walls and furniture, not overlays.
export function buildGuestFit6F(T, guest) {
 const {datum:y,room,door,sweep}=guest.userData;
 const turn=[13.83,15.03,1.72,2.92];
 const aisle=[13.81,14.81,2.18,4.90];
 const wardrobeAccess=[15.00,15.93,1.02,2.55];
 if(y!==24.5||Math.abs(room.west-13.73)>1e-6||Math.abs(room.east-16.64)>1e-6||
    Math.abs(door.north-1.45)>1e-6||Math.abs(door.south-2.75)>1e-6||
    Math.abs(sweep[1][3]-sweep[1][2]-1.2)>1e-6)throw Error('Room-fit anchors changed');
 const g=new T.Group();g.name='6F compact double bed and sliding wardrobe';guest.add(g);
 const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.84});
 const wood=mat(0x654038),linen=mat(0xffe4c4),quilt=mat(0x963e51),cab=mat(0x8b6252),face=mat(0xcfaa83),metal=mat(0xdcb681);
 const route=new T.MeshBasicMaterial({color:0x3dad84,transparent:true,opacity:.56,depthWrite:false,toneMapped:false});
 const outline=new T.MeshBasicMaterial({color:0x127585,toneMapped:false});
 const box=(parent,piece,x0,x1,y0,y1,z0,z1,m)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),m);
  mesh.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  mesh.userData.guestFitRole=piece;parent.add(mesh);return mesh;
 };
 const bed=new T.Group();bed.name='compact double bed';g.add(bed);
 box(bed,'solid',14.85,16.58,y,y+.25,3.21,5.30,wood);
 box(bed,'solid',14.85,16.58,y+.25,y+1.09,5.21,5.30,wood);
 box(bed,'solid',14.91,16.51,y+.25,y+.49,3.21,5.21,linen);
 box(bed,'solid',14.92,16.50,y+.49,y+.535,3.23,4.60,quilt);
 for(const x of [15.02,15.81])box(bed,'solid',x,x+.58,y+.49,y+.60,4.71,5.10,linen);
 const wardrobe=new T.Group();wardrobe.name='sliding-door wardrobe';g.add(wardrobe);
 box(wardrobe,'solid',16.00,16.58,y,y+2.12,1.01,2.56,cab);
 for(const [a,b] of [[1.027,1.784],[1.792,2.543]])box(wardrobe,'solid',15.985,16.00,y+.055,y+2.062,a,b,face);
 for(const z of [1.76,1.82])box(wardrobe,'solid',15.97,15.985,y+.99,y+1.24,z,z+.015,metal);
 // Subtle transverse room-side strip and an outlined turning square. Neither
 // label nor marker is a support mesh, and both clear zones also exist unmarked.
 const [u,v,a,b]=aisle;box(g,'guide',u,v,y+.016,y+.020,a,b,route);
 const [x0,x1,z0,z1]=turn,t=.035;
 for(const [l,r,s,e] of [[x0,x1,z0,z0+t],[x0,x1,z1-t,z1],[x0,x0+t,z0+t,z1-t],[x1-t,x1,z0+t,z1-t]])
  box(g,'guide',l,r,y+.051,y+.057,s,e,outline);
 g.userData={turn,aisle,wardrobeAccess,walkable:false};
 return {group:g,bed,wardrobe};
}
