// Isolated fit-out, shares the already-built 2F slab. No independent floor or UI.
export function buildWestRetailGallery2F(T,sector){
 if(!sector?.bounds||!sector?.floor||sector.bounds.level!==6)throw Error('Pinned 2F retail receiver required');
 const theta=5*Math.PI/6,n=[Math.cos(theta),Math.sin(theta)],t=[-n[1],n[0]];
 const p=(r,w)=>[r*n[0]+w*t[0],r*n[1]+w*t[1]];
 const root=new T.Group();root.name='2F west jewelry gallery candidate';
 root.position.copy(sector.root.position);root.rotation.y=-theta;
 const name='西側珠寶藝廊 / West Jewelry Gallery';
 const lime=new T.MeshStandardMaterial({color:0xd7d0bc,roughness:.82});
 const wood=new T.MeshStandardMaterial({color:0x58493d,roughness:.64});
 const velvet=new T.MeshStandardMaterial({color:0x576657,roughness:.94});
 const marker=new T.MeshStandardMaterial({color:0xc6a654,metalness:.56,roughness:.42});
 const glass=new T.MeshStandardMaterial({color:0xb8d9d4,transparent:true,opacity:.40,roughness:.13,depthWrite:false});
 function make(label,geo,m,r,y,w){
  const o=new T.Mesh(geo,m);o.name=label;o.position.set(r,y,w);root.add(o);return o;
 }
 const box=(label,r0,r1,w0,w1,y0,y1,m)=>make(label,new T.BoxGeometry(r1-r0,y1-y0,w1-w0),m,(r0+r1)/2,(y0+y1)/2,(w0+w1)/2);
 const door={r0:10.25,r1:10.41,w0:-.86,w1:.86,head:2.42};
 const room={r0:door.r0,r1:13.18,w0:-2.10,w1:2.10};
 box('Gallery left front jamb',door.r0,door.r1,room.w0,door.w0,0,2.70,lime);
 box('Gallery right front jamb',door.r0,door.r1,door.w1,room.w1,0,2.70,lime);
 box('Gallery header',door.r0,door.r1,door.w0,door.w1,door.head,2.70,lime);
 box('Gallery back wall',13.10,13.26,room.w0,room.w1,0,2.70,wood);
 for(const sign of [-1,1]){
  const side=sign<0?[-2.10,-1.94]:[1.94,2.10];
  const display=sign<0?[-1.81,-1.02]:[1.02,1.81];
  box('Gallery side wall '+sign,door.r1,13.10,...side,0,2.70,lime);
  box('Jewelry case base '+sign,11.39,12.62,...display,0,.82,wood);
  box('Jewelry case velvet pad '+sign,11.43,12.58,display[0]+.04,display[1]-.04,.82,.87,velvet);
  for(const r of [11.64,12.01,12.38]){
   const w=(display[0]+display[1])/2;
   const jewel=make('Jewelry metal reading sample',new T.TorusGeometry(.063,.017,8,18),marker,r,.96,w);
   jewel.rotation.x=-Math.PI/4;
  }
  box('Jewelry case glass cover '+sign,11.43,12.58,display[0]+.04,display[1]-.04,1.09,1.12,glass);
 }
 const turn={r0:11.48,r1:12.98,w0:-.75,w1:.75};
 const end=p(12.23,0),start=sector.bounds.pos(-7.59,4.12);
 root.userData={name,prototype:true,walkInProduction:false};
 root.updateWorldMatrix(true,true);
 return {root,door,room,turn,p,start,end,theta,name};
}
