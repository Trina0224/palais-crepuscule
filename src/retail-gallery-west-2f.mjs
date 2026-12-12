// West-zone fit-out on the existing 2F receiving slab; deliberately no new floor.
export function buildWestRetailGallery2F(T,sector){
 if(!sector?.bounds||!sector?.floor||sector.bounds.level!==6)throw Error('Pinned 2F retail receiver required');
 const theta=5*Math.PI/6,n=[Math.cos(theta),Math.sin(theta)],t=[-n[1],n[0]];
 const p=(r,w)=>[r*n[0]+w*t[0],r*n[1]+w*t[1]];
 const root=new T.Group();root.name='2F west jewelry gallery';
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
 root.userData={name,requiresVerifiedWalkDomain:true};
 root.updateWorldMatrix(true,true);
 return {root,door,room,turn,p,start,end,theta,name};
}

export function prepareWestRetailWalk2F(T,shop,doc){
 const theta=shop.theta,c=Math.cos(theta),s=Math.sin(theta),a0=Math.atan2(shop.start[1],shop.start[0])+2*Math.PI;
 const local=(x,z)=>[x*c+z*s,-x*s+z*c];
 const domain=(x,z)=>{
  const rho=Math.hypot(x,z),a=(Math.atan2(z,x)+2*Math.PI)%(2*Math.PI),[r,w]=local(x,z);
  if(r>=8.13&&r<=12.982&&Math.abs(w)<= (r>10.42?.94:.86))return true;
  // Public route, selected arc only: 7.50 m to 9.70 m is the pre-existing
  // measured 2.20 m ring strip. Rail-adjacent untested areas remain closed.
  return rho>=7.50&&rho<=9.70&&a>=theta-.057&&a<=a0+.049;
 };
 const display=(x,z)=>{const [r,w]=local(x,z);return r>10.55&&Math.abs(w)<.94;};
 const byRadius=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
 const waypoints=[...Array.from({length:7},(_,i)=>byRadius(8.25,Math.PI-(Math.PI-theta)*i/6)),shop.end];
 const stone=new T.MeshStandardMaterial({color:0x8c7862,roughness:.82});
 for(const w of [-.91,.91]){
  const trim=new T.Mesh(new T.BoxGeometry(.065,2.56,.095),stone);
  trim.name='Gallery outer-face stone trim';trim.position.set(10.24,1.28,w);shop.root.add(trim);
 }
 if(doc){
  const card=doc.createElement('canvas');card.width=1024;card.height=188;
  const cx=card.getContext('2d');cx.fillStyle='#4b5752';cx.fillRect(0,0,1024,188);
  cx.strokeStyle='#aaa38c';cx.strokeRect(10,10,1004,168);
  cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#faf3e7';
  cx.font='bold 68px system-ui';cx.fillText('西側珠寶藝廊',512,69);
  cx.font='34px system-ui';cx.fillText('WEST JEWELRY GALLERY',512,141);
  const map=new T.CanvasTexture(card);map.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(1.65,.30),new T.MeshBasicMaterial({map,toneMapped:false}));
  sign.name='Bilingual west jewelry gallery sign above threshold';sign.position.set(10.209,2.583,0);
  sign.rotation.y=-Math.PI/2;shop.root.add(sign);
 }
 // Small flush marks in the established route, never used for support.
 const p=[];
 const mark=(x,z,dx,dz)=>{
  const [r,w]=local(x,z),[u,v]=local(dx,dz);
  p.push(r+u*.21,.006,w+v*.21,r-u*.16+v*.115,.006,w-v*.16-u*.115,r-u*.16-v*.115,.006,w-v*.16+u*.115);
 };
 for(let j=1;j<waypoints.length;j++){
  const [x,z]=waypoints[j-1],[X,Z]=waypoints[j],n=Math.hypot(X-x,Z-z),u=(X-x)/n,v=(Z-z)/n;
  if(j<waypoints.length-1)mark((x+X)/2,(z+Z)/2,u,v);
  else for(const r of [8.9,9.60,10.73,11.54]){const [a,b]=shop.p(r,0);mark(a,b,c,s);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 const arrows=new T.Mesh(g,new T.MeshBasicMaterial({color:0x777468,side:T.DoubleSide}));
 arrows.name='West gallery flush route inlays';shop.root.add(arrows);
 return {domain,display,waypoints,arrows};
}
